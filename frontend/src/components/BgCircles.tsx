export default function BgCircles() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <img
        alt=""
        src="/assets/bg-circle-lg.svg"
        className="anim-float-a absolute left-[-140px] top-[-90px] size-[420px] sm:size-[520px] lg:size-[600px] max-w-none select-none"
      />
      <img
        alt=""
        src="/assets/bg-circle-md.svg"
        className="anim-float-b absolute right-[-110px] top-[34%] size-[320px] sm:size-[400px] lg:size-[480px] max-w-none select-none"
      />
      <img
        alt=""
        src="/assets/bg-circle-lg.svg"
        className="anim-float-c absolute left-[-160px] bottom-[-140px] size-[440px] sm:size-[520px] lg:size-[600px] max-w-none select-none"
      />
    </div>
  );
}
