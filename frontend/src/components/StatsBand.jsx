import { useCountUp } from '../hooks.js'
import { CATALOG, RULE_COUNT } from '../data/catalog.js'

function Stat({ n, suffix = '', label, sub }) {
  const [ref, v] = useCountUp(n)
  return (
    <div className="stat" ref={ref}>
      <b>{v}{suffix}</b><span>{label}</span><small>{sub}</small>
    </div>
  )
}
export default function StatsBand() {
  return (
    <div className="stats">
      <div className="wrap stats-in">
        <Stat n={RULE_COUNT} label="Safety rules" sub="in this demo rule set" />
        <Stat n={CATALOG.length} label="Medicines" sub="in the demo catalog" />
        <Stat n={4} label="Severity levels" sub="minor to critical" />
        <Stat n={0} label="Records stored" sub="demo data stays in your browser" />
      </div>
    </div>
  )
}
