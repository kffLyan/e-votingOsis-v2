package server

import (
	"net/http"
	"strings"
)

const resetVotesConfirmation = "RESET SUARA"

type resetVotesResponse struct {
	VotesDeleted int64        `json:"votes_deleted"`
	TokensReset  int64        `json:"tokens_reset"`
	Election     electionInfo `json:"election"`
}

func (s *Server) handleAdminResetVotes(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Confirmation string `json:"confirmation"`
	}
	if err := decodeJSON(w, r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid_request", "Format request tidak valid.")
		return
	}
	if strings.TrimSpace(req.Confirmation) != resetVotesConfirmation {
		writeError(w, http.StatusUnprocessableEntity, "confirmation_mismatch", `Ketik "RESET SUARA" untuk mengonfirmasi reset data suara.`)
		return
	}

	ctx := r.Context()
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		s.logError("begin reset votes", err)
		writeInternalError(w)
		return
	}
	defer tx.Rollback()

	// Lock order matches ballot/vote flows: election_settings -> ballot_sessions -> tokens -> votes.
	var previousStatus string
	if err := tx.QueryRowContext(ctx, `SELECT status FROM election_settings WHERE id = 1 FOR UPDATE`).Scan(&previousStatus); err != nil {
		s.logError("lock election for reset votes", err)
		writeInternalError(w)
		return
	}

	if _, err := tx.ExecContext(ctx, `DELETE FROM ballot_sessions`); err != nil {
		s.logError("delete ballot sessions for reset", err)
		writeInternalError(w)
		return
	}

	tokenRes, err := tx.ExecContext(ctx,
		`UPDATE tokens SET status = 'unused', reserved_until = NULL, used_at = NULL
		 WHERE status IN ('used', 'in_use')`,
	)
	if err != nil {
		s.logError("reset tokens for reset votes", err)
		writeInternalError(w)
		return
	}
	tokensReset, _ := tokenRes.RowsAffected()

	voteRes, err := tx.ExecContext(ctx, `DELETE FROM votes`)
	if err != nil {
		s.logError("delete votes for reset", err)
		writeInternalError(w)
		return
	}
	votesDeleted, _ := voteRes.RowsAffected()

	now := s.now().UTC()
	if _, err := tx.ExecContext(ctx,
		`UPDATE election_settings SET status = 'draft', opened_at = NULL, closed_at = NULL, updated_at = ? WHERE id = 1`,
		now,
	); err != nil {
		s.logError("reset election after reset votes", err)
		writeInternalError(w)
		return
	}
	if err := tx.Commit(); err != nil {
		s.logError("commit reset votes", err)
		writeInternalError(w)
		return
	}

	admin := adminFrom(r)
	s.auditAdmin(ctx, admin.ID, "votes_reset", map[string]any{
		"votes_deleted":            votesDeleted,
		"tokens_reset":             tokensReset,
		"previous_election_status": previousStatus,
	}, s.clientIP(r))
	s.publishDashboard()

	election, err := s.getElection(ctx)
	if err != nil {
		s.logError("load election after reset votes", err)
		writeInternalError(w)
		return
	}
	writeJSON(w, http.StatusOK, resetVotesResponse{
		VotesDeleted: votesDeleted,
		TokensReset:  tokensReset,
		Election:     election,
	})
}
