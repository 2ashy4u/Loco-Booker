export default function Footer() {
  return (
    <div className="wrapper py-8 text-center" id="wrapper-footer">
      <div className="row m-0">
        <div className="col-md-12 p-0">
          <footer className="site-footer" id="colophon">
            <div className="site-info">
              <img style={{ margin: "-32px 0 40px 0" }} src="/wp-content/themes/understrap/img/logo-purple.svg" alt="" />{" "}
              <br />
              Copyright {new Date().getFullYear()} BookerLAB ©. All rights reserved.
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
