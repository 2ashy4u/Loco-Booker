import Link from "next/link";
import { menu, type MenuItem } from "@/lib/content";

function liClass(item: MenuItem, active: Record<string, string>) {
  return [item.className, active[item.id]].filter(Boolean).join(" ");
}

export default function Header({ isFront, activeMenu }: { isFront: boolean; activeMenu: Record<string, string> }) {
  return (
    <div id="wrapper-navbar" itemScope itemType="http://schema.org/WebSite">
      <div id="notice">
        <div className="container">
          <h3 style={{ textAlign: "center", color: "#eee", margin: ".7em" }}>
            BookerLAB is currently closed for the holidays, and not fulfilling orders. If you need technical
            assistance, please email us at <a href="”mailto:Info@BookerLAB.com”">Info@BookerLAB.com</a>.
          </h3>
        </div>
      </div>

      <div id="top-bar" className="container px-md-5 px-3"></div>

      <a className="skip-link sr-only sr-only-focusable" href="#content">
        Skip to content
      </a>

      <nav className="navbar navbar-expand-md navbar-dark">
        <div className="container">
          <Link href="/" className="navbar-brand custom-logo-link" rel="home" aria-current={isFront ? "page" : undefined}>
            <img src="/wp-content/uploads/2019/03/logo.svg" className="img-fluid" alt="BookerLAB" decoding="async" />
          </Link>
          <button
            className="navbar-toggler"
            type="button"
            data-toggle="collapse"
            data-target="#navbarMainNav"
            aria-controls="navbarMainNav"
            aria-expanded="false"
            aria-label="Toggle navigation"
          >
            <span className="navbar-toggler-icon"></span>
          </button>

          <div id="navbarMainNav" className="collapse navbar-collapse px-0">
            <ul id="main-menu" className="navbar-nav ml-auto">
              {menu.map((item) => (
                <li
                  key={item.id}
                  itemScope
                  itemType="https://www.schema.org/SiteNavigationElement"
                  id={`menu-item-${item.id}`}
                  className={liClass(item, activeMenu)}
                >
                  {item.children ? (
                    <>
                      <a
                        title={item.title}
                        href="#"
                        data-toggle="dropdown"
                        aria-haspopup="true"
                        aria-expanded="false"
                        className="dropdown-toggle nav-link"
                        id={`menu-item-dropdown-${item.id}`}
                      >
                        {item.title}
                      </a>
                      <ul className="dropdown-menu" aria-labelledby={`menu-item-dropdown-${item.id}`} role="menu">
                        {item.children.map((child) => (
                          <li
                            key={child.id}
                            itemScope
                            itemType="https://www.schema.org/SiteNavigationElement"
                            id={`menu-item-${child.id}`}
                            className={liClass(child, activeMenu)}
                          >
                            <Link title={child.title} href={child.href} className="dropdown-item">
                              {child.title}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <Link title={item.title} href={item.href} className="nav-link">
                      {item.title}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </nav>
    </div>
  );
}
