const rep = (n: number) => Array.from({ length: n }, (_, i) => i)
export function Emblem({ i }: { i: number }) {
  return (
    <svg
      viewBox="-54 -54 108 108"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      className={"emblem em" + i}
      aria-hidden="true"
    >
      {i === 0 && (
        <>
          {rep(5).map((j) => (
            <circle key={j} r={8 + 8 * j} />
          ))}
          <g className="spin">
            <path d="M0 0 L0 -41 A41 41 0 0 1 36 -20Z" fill="currentColor" opacity=".35" />
            <path d="M0 0V-45" />
            <circle cx={-19} cy={-15} r={3} fill="currentColor" />
          </g>
          <path d="M-45 0H45 M0 -45V45" strokeDasharray="2 3" />
        </>
      )}
      {i === 1 && (
        <g className="spin">
          {rep(7).map((j) => (
            <circle key={j} cy="-19" r="22" transform={"rotate(" + (j * 360) / 7 + ")"} />
          ))}
        </g>
      )}
      {i === 2 && (
        <g className="reverse">
          {rep(16).map((j) => (
            <ellipse key={j} rx="42" ry="17" transform={"rotate(" + j * 11.25 + ")"} />
          ))}
        </g>
      )}
      {i === 3 && (
        <>
          {rep(12).map((j) => (
            <path key={j} d="M-38 0Q0 -53 38 0Q0 53 -38 0Z" transform={"scale(1 " + (j + 1) / 12 + ")"} />
          ))}
          <circle r="15" fill="var(--panel)" />
          <circle className="scanDot" r="7" fill="currentColor" />
        </>
      )}
      {i === 4 && (
        <g transform="skewY(-19)">
          {rep(11).map((j) => (
            <path
              key={j}
              d={"M-33 " + (j * 5 - 24) + "h" + (j % 3 === 0 ? 48 : 65)}
              strokeWidth={2.8}
              strokeDasharray="43 3 19"
              className="dash"
              style={{ animationDelay: -j * 0.18 + "s" }}
            />
          ))}
        </g>
      )}
      {i === 5 && (
        <g className="reverse">
          {rep(12).map((j) => (
            <rect key={j} x="-31" y="-31" width="62" height="62" transform={"rotate(" + j * 7.5 + ")"} />
          ))}
        </g>
      )}
      {i === 6 && (
        <g className="spin">
          {rep(12).map((j) => (
            <path
              key={j}
              transform={"rotate(" + j * 30 + ")"}
              d="M-4 -14L-25 -33Q-20 -37 -13 -39L2 -15Z"
              fill="currentColor"
            />
          ))}
        </g>
      )}
      {i === 7 &&
        rep(10).map((j) => (
          <path key={j} d={"M-38 " + (j * 5 - 23) + "l38 17 38 -17" + (j === 0 ? "l-38 -17Z" : "")} />
        ))}
    </svg>
  )
}
