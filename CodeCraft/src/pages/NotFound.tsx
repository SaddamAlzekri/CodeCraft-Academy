import { Link } from "react-router";

function NotFound() {
  return (
    <div className="not-found">
      <h1>404</h1>
      <h2>Page Not Found</h2>
      <p>The Page You Are Looing For Is Not Here</p>
      <Link to="/">Go To Home Page</Link>
    </div>
  )
}

export default NotFound;