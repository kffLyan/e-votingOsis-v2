export default function BgCircles() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <img
        alt=""
        src="/assets/bg-circle-lg.svg"
        className="anim-float-a absolute left-[-141px] top-[-79px] size-[557px] max-w-none select-none"
      />
      <img
        alt=""
        src="/assets/bg-circle-md.svg"
        className="anim-float-b absolute left-[138px] top-[385px] size-[369px] max-w-none select-none"
      />
      <img
        alt=""
        src="/assets/bg-circle-lg.svg"
        className="anim-float-c absolute left-[-169px] top-[560px] size-[557px] max-w-none select-none"
      />
    </div>
  );
}
