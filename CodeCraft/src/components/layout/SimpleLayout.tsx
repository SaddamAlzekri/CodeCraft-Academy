import { Outlet } from "react-router";

import Header from "./Header";

function SimpleLayout() {
  return (
    <>
      <Header />
      <main>
        <Outlet />
      </main>
    </>
  )
}

export default SimpleLayout;