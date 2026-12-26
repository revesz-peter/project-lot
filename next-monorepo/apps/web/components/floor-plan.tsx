import type { Home } from "@/lib/homes"

// Illustrative layouts supplied only for the two demo apartments.
export function FloorPlan({ home }: { home: Home }) {
  const large = home.id === "lagymanyos"
  return (
    <svg
      viewBox="0 0 520 390"
      role="img"
      aria-label={
        home.area +
        " – szemléltető alaprajz, " +
        home.size +
        " m², " +
        home.rooms +
        " szoba, " +
        home.balcony +
        " m² erkély"
      }
      className="floor-plan"
    >
      <rect width="520" height="390" fill="#fafafa" />
      <g stroke="#c7bbeb" strokeWidth="2" fill="#f3efff">
        <rect x="46" y="23" width="210" height="48" />
      </g>
      <path fill="white" d="M46 71H474V341H46Z" />
      <path fill="#f2f4f6" d="M46 245H164V341H46Z" />
      <g stroke="#232229" strokeWidth="6" fill="none" strokeLinecap="square">
        <path d="M46 71H474V341H276M235 341H46V71" />
        <path d="M46 245H164V275M164 311V341M300 71V160M300 201V246M300 294V341" />
        {large ? (
          <path d="M300 215H474" />
        ) : (
          <path d="M46 164H98M137 164H172V71" />
        )}
      </g>
      <g fill="none" stroke="#9993ac" strokeWidth="1.5">
        <path d="M235 341v-41a41 41 0 0 1 41 41M300 160h41a41 41 0 0 1-41 41M164 275h-36a36 36 0 0 0 36 36" />
        {large && <path d="M300 246h48a48 48 0 0 1-48 48" />}
      </g>
      <path
        stroke="white"
        strokeWidth="7"
        d="M77 71H222M353 71H428M46 105V196M474 122V181M474 251V308"
      />
      <path
        stroke="#9480cd"
        strokeWidth="2"
        d="M77 71H222M353 71H428M46 105V196M474 122V181M474 251V308"
      />
      <g fontSize="15" fontWeight="500" textAnchor="middle" fill="#34313c">
        <text x="151" y="52" fill="#5940b4">
          Erkély · {home.balcony} m²
        </text>
        {large ? (
          <>
            <text x="171" y="147">
              Nappali + konyha
            </text>
            <text x="171" y="170">
              25 m²
            </text>
          </>
        ) : (
          <>
            <text x="106" y="115">
              Konyha
            </text>
            <text x="106" y="137">
              6 m²
            </text>
            <text x="202" y="188">
              Galériás nappali
            </text>
            <text x="202" y="209">
              16 m²
            </text>
          </>
        )}
        <text x="393" y={large ? 137 : 198}>
          Hálószoba
        </text>
        <text x="393" y={large ? 159 : 220}>
          {large ? 14 : 15} m²
        </text>
        {large && (
          <>
            <text x="400" y="273">
              Szoba
            </text>
            <text x="400" y="295">
              11 m²
            </text>
          </>
        )}
        <text x="93" y="285">
          Fürdő
        </text>
        <text x="93" y="305">
          5 m²
        </text>
        <text x="232" y="284">
          Előtér
        </text>
        <text x="232" y="306">
          {large ? 7 : 6} m²
        </text>
        <text x="260" y="373" fontSize="13" fill="#62616a">
          Mintaalaprajz · nem méretarányos
        </text>
      </g>
    </svg>
  )
}
