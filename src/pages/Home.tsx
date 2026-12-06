import { Link } from '@tanstack/react-router'

export default function Home() {
  return (
    <div className="page">
      <h1>Confluence</h1>
      <p>SMC trade confirmation. Phase 2: the rule engine.</p>
      <p>
        <Link to="/candles-test">Open the candles test page</Link>
      </p>
      <p>
        <Link to="/news-test">Open the news test page</Link>
      </p>
      <p>
        <Link to="/builder-test">Open the candle builder test page</Link>
      </p>
      <p>
        <Link to="/structure-test">Open the structure test page</Link>
      </p>
    </div>
  )
}
