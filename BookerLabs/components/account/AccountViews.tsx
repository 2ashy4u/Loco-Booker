import Link from "next/link";
import type { Address, Customer, Download, OrderDetail, OrderSummary } from "@/lib/account/types";
import { STATUS_LABELS } from "@/lib/account/types";
import { countryName } from "@/lib/account/countries";
import { logout } from "@/app/my-account/actions";

// WooCommerce My Account templates, rebuilt with the same markup so the existing CSS applies.

const NAV = [
  ["dashboard", "/my-account/", "Dashboard"],
  ["orders", "/my-account/orders/", "Orders"],
  ["downloads", "/my-account/downloads/", "Downloads"],
  ["edit-address", "/my-account/edit-address/", "Addresses"],
  ["edit-account", "/my-account/edit-account/", "Account details"],
  ["customer-logout", "/my-account/customer-logout/", "Log out"],
] as const;

export function AccountNav({ active }: { active: string }) {
  return (
    <nav className="woocommerce-MyAccount-navigation" aria-label="Account pages">
      <ul>
        {NAV.map(([key, href, label]) => (
          <li key={key} className={`woocommerce-MyAccount-navigation-link woocommerce-MyAccount-navigation-link--${key}${active === key ? " is-active" : ""}`}>
            <Link href={href} aria-current={active === key ? "page" : undefined}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function Price({ amount }: { amount: number }) {
  return (
    <span className="woocommerce-Price-amount amount">
      <bdi>
        <span className="woocommerce-Price-currencySymbol">$</span>
        {amount.toFixed(2)}
      </bdi>
    </span>
  );
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "America/New_York" });

function InfoNotice({ children }: { children: React.ReactNode }) {
  return <div className="woocommerce-message woocommerce-message--info woocommerce-Message woocommerce-Message--info woocommerce-info">{children}</div>;
}

export function Dashboard({ customer }: { customer: Customer }) {
  return (
    <>
      <p>
        Hello <strong>{customer.display_name}</strong> (not <strong>{customer.display_name}</strong>?{" "}
        <Link href="/my-account/customer-logout/">Log out</Link>)
      </p>
      <p>
        From your account dashboard you can view your <Link href="/my-account/orders/">recent orders</Link>, manage your{" "}
        <Link href="/my-account/edit-address/">shipping and billing addresses</Link>, and{" "}
        <Link href="/my-account/edit-account/">edit your password and account details</Link>.
      </p>
    </>
  );
}

export function Orders({ orders, page, totalPages }: { orders: OrderSummary[]; page: number; totalPages: number }) {
  if (!orders.length) {
    return (
      <InfoNotice>
        No order has been made yet.{" "}
        <Link className="woocommerce-Button button" href="/product/">
          Browse products
        </Link>
      </InfoNotice>
    );
  }
  return (
    <>
      <table className="woocommerce-orders-table woocommerce-MyAccount-orders shop_table shop_table_responsive my_account_orders account-orders-table">
        <thead>
          <tr>
            {["Order", "Date", "Status", "Total", "Actions"].map((h) => (
              <th key={h} scope="col" className={`woocommerce-orders-table__header woocommerce-orders-table__header-order-${h.toLowerCase()}`}>
                <span className="nobr">{h}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id} className={`woocommerce-orders-table__row woocommerce-orders-table__row--status-${o.status} order`}>
              <th className="woocommerce-orders-table__cell woocommerce-orders-table__cell-order-number" data-title="Order" scope="row">
                <Link href={`/my-account/view-order/${o.id}/`} aria-label={`View order number ${o.number}`}>
                  #{o.number}
                </Link>
              </th>
              <td className="woocommerce-orders-table__cell woocommerce-orders-table__cell-order-date" data-title="Date">
                <time dateTime={o.date_created}>{formatDate(o.date_created)}</time>
              </td>
              <td className="woocommerce-orders-table__cell woocommerce-orders-table__cell-order-status" data-title="Status">
                {STATUS_LABELS[o.status]}
              </td>
              <td className="woocommerce-orders-table__cell woocommerce-orders-table__cell-order-total" data-title="Total">
                <Price amount={o.total} /> for {o.item_count} item{o.item_count === 1 ? "" : "s"}
              </td>
              <td className="woocommerce-orders-table__cell woocommerce-orders-table__cell-order-actions" data-title="Actions">
                <Link href={`/my-account/view-order/${o.id}/`} className="woocommerce-button button view" aria-label={`View order number ${o.number}`}>
                  View
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {totalPages > 1 && (
        <div className="woocommerce-pagination woocommerce-pagination--without-numbers woocommerce-Pagination">
          {page > 1 && (
            <Link className="woocommerce-button woocommerce-button--previous woocommerce-Button woocommerce-Button--previous button" href={page === 2 ? "/my-account/orders/" : `/my-account/orders/${page - 1}/`}>
              Previous
            </Link>
          )}
          {page < totalPages && (
            <Link className="woocommerce-button woocommerce-button--next woocommerce-Button woocommerce-Button--next button" href={`/my-account/orders/${page + 1}/`}>
              Next
            </Link>
          )}
        </div>
      )}
    </>
  );
}

function AddressBlock({ address }: { address: Address }) {
  const lines = [
    `${address.first_name} ${address.last_name}`.trim(),
    address.company,
    address.address_1,
    address.address_2,
    [address.city, address.state, address.postcode].filter(Boolean).join(", ").replace(/, (\S+)$/, " $1"),
    address.country && address.country !== "US" ? countryName(address.country) : "",
  ].filter(Boolean);
  return (
    <address>
      {lines.map((l, i) => (
        <span key={i}>
          {l}
          {i < lines.length - 1 && <br />}
        </span>
      ))}
      {address.phone && <p className="woocommerce-customer-details--phone">{address.phone}</p>}
      {address.email && <p className="woocommerce-customer-details--email">{address.email}</p>}
    </address>
  );
}

export function ViewOrder({ order }: { order: OrderDetail }) {
  const rows: [string, React.ReactNode][] = [["Subtotal:", <Price key="s" amount={order.subtotal} />]];
  if (order.discount_total) rows.push(["Discount:", <>-<Price amount={order.discount_total} /></>]);
  rows.push(["Shipping:", <><Price amount={order.shipping_total} />&nbsp;<small className="shipped_via">via {order.shipping_method}</small></>]);
  if (order.tax_total) rows.push(["Tax:", <Price key="t" amount={order.tax_total} />]);
  rows.push(["Payment method:", order.payment_method_title], ["Total:", <Price key="g" amount={order.total} />]);

  return (
    <>
      <p>
        Order #<mark className="order-number">{order.number}</mark> was placed on{" "}
        <mark className="order-date">{formatDate(order.date_created)}</mark> and is currently{" "}
        <mark className="order-status">{STATUS_LABELS[order.status]}</mark>.
      </p>
      <section className="woocommerce-order-details">
        <h2 className="woocommerce-order-details__title">Order details</h2>
        <table className="woocommerce-table woocommerce-table--order-details shop_table order_details">
          <thead>
            <tr>
              <th className="woocommerce-table__product-name product-name">Product</th>
              <th className="woocommerce-table__product-table product-total">Total</th>
            </tr>
          </thead>
          <tbody>
            {order.lines.map((l, i) => (
              <tr key={i} className="woocommerce-table__line-item order_item">
                <td className="woocommerce-table__product-name product-name">
                  {l.product_path ? <Link href={l.product_path}>{l.name}</Link> : l.name}{" "}
                  <strong className="product-quantity">×&nbsp;{l.quantity}</strong>
                  {Object.keys(l.meta).length > 0 && (
                    <ul className="wc-item-meta">
                      {Object.entries(l.meta).map(([k, v]) => (
                        <li key={k}>
                          <strong className="wc-item-meta-label">{k}:</strong> <p>{v}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </td>
                <td className="woocommerce-table__product-total product-total">
                  <Price amount={l.total} />
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            {rows.map(([label, value]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>{value}</td>
              </tr>
            ))}
            {order.customer_note && (
              <tr>
                <th>Note:</th>
                <td>{order.customer_note}</td>
              </tr>
            )}
          </tfoot>
        </table>
      </section>
      <section className="woocommerce-customer-details">
        <section className="woocommerce-columns woocommerce-columns--2 woocommerce-columns--addresses col2-set addresses">
          <div className="woocommerce-column woocommerce-column--1 woocommerce-column--billing-address col-1">
            <h2 className="woocommerce-column__title">Billing address</h2>
            <AddressBlock address={order.billing} />
          </div>
          {order.shipping && (
            <div className="woocommerce-column woocommerce-column--2 woocommerce-column--shipping-address col-2">
              <h2 className="woocommerce-column__title">Shipping address</h2>
              <AddressBlock address={order.shipping} />
            </div>
          )}
        </section>
      </section>
    </>
  );
}

export function Downloads({ downloads }: { downloads: Download[] }) {
  if (!downloads.length) {
    return (
      <InfoNotice>
        No downloads available yet.{" "}
        <Link className="woocommerce-Button button" href="/product/">
          Browse products
        </Link>
      </InfoNotice>
    );
  }
  return (
    <table className="woocommerce-table woocommerce-table--order-downloads shop_table shop_table_responsive order_details">
      <thead>
        <tr>
          <th><span className="nobr">Product</span></th>
          <th><span className="nobr">Downloads remaining</span></th>
          <th><span className="nobr">Expires</span></th>
          <th><span className="nobr">Download</span></th>
        </tr>
      </thead>
      <tbody>
        {downloads.map((d, i) => (
          <tr key={i}>
            <td data-title="Product"><Link href={d.product_path}>{d.product_name}</Link></td>
            <td data-title="Downloads remaining">{d.downloads_remaining ?? "∞"}</td>
            <td data-title="Expires">{d.access_expires ? formatDate(d.access_expires) : "Never"}</td>
            <td data-title="Download"><a href={d.download_url} className="woocommerce-MyAccount-downloads-file button alt">{d.download_name}</a></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Addresses({ customer }: { customer: Customer }) {
  return (
    <>
      <p>The following addresses will be used on the checkout page by default.</p>
      <div className="u-columns woocommerce-Addresses col2-set addresses">
        {(["billing", "shipping"] as const).map((type, i) => (
          <div key={type} className={`u-column${i + 1} col-${i + 1} woocommerce-Address`}>
            <header className="woocommerce-Address-title title">
              <h2>{type === "billing" ? "Billing address" : "Shipping address"}</h2>
              <Link href={`/my-account/edit-address/${type}/`} className="edit">
                {customer[type] ? "Edit" : "Add"} {type === "billing" ? "Billing address" : "Shipping address"}
              </Link>
            </header>
            {customer[type] ? <AddressBlock address={customer[type]!} /> : <address>You have not set up this type of address yet.</address>}
          </div>
        ))}
      </div>
    </>
  );
}

export function LogoutConfirm() {
  return (
    <div className="woocommerce-info">
      Are you sure you want to log out?{" "}
      <form action={logout} style={{ display: "inline" }}>
        <button type="submit" className="btn btn-link p-0 align-baseline">
          Confirm and log out
        </button>
      </form>
    </div>
  );
}
