//import "./Header.css";
import Navbar from "./Navbar";

function Header() {
  return (
    <header className="site-header">
      <div>
        <a className="site-logo" href="/">
          CodeCraft Academy
        </a>
      </div>

	  <Navbar />
    </header>
  );
}
export default Header;
