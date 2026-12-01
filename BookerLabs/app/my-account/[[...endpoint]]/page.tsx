import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import SiteShell from "@/components/SiteShell";
import { AddressForm, DetailsForm, LoginForm, LostPasswordForm } from "@/components/account/AccountForms";
import { AccountNav, Addresses, Dashboard, Downloads, LogoutConfirm, Orders, ViewOrder } from "@/components/account/AccountViews";
import { getAccountBackend } from "@/lib/account/backend";
import { getSessionCustomerId } from "@/lib/account/session";
import { getPage } from "@/lib/content";
import { pageMetadata } from "@/lib/metadata";

// WooCommerce endpoints: /my-account/<endpoint>/<value>/
type Props = { params: Promise<{ endpoint?: string[] }> };

export const dynamic = "force-dynamic";

const ORDERS_PER_PAGE = 10;

function shell() {
  const page = getPage("/my-account/");
  if (!page) throw new Error("content/pages/my-account.json is missing; run the exporter.");
  return page;
}

export async function generateMetadata(): Promise<Metadata> {
  return { ...pageMetadata(shell()), robots: "noindex, follow" };
}

export default async function MyAccount({ params }: Props) {
  const [endpoint = "", value] = (await params).endpoint ?? [];
  const page = shell();
  const backend = await getAccountBackend();
  const customerId = await getSessionCustomerId();
  const customer = customerId ? await backend.getCustomer(customerId) : null;

  if (!customer) {
    if (endpoint === "lost-password") {
      return (
        <SiteShell page={{ ...page, bodyClass: `${page.bodyClass} woocommerce-lost-password` }}>
          <div className="woocommerce">
            <LostPasswordForm />
          </div>
        </SiteShell>
      );
    }
    if (endpoint) redirect("/my-account/");
    return (
      <SiteShell page={page}>
        <div className="woocommerce">
          <LoginForm />
        </div>
      </SiteShell>
    );
  }

  let active = endpoint || "dashboard";
  let content: React.ReactNode;
  switch (endpoint) {
    case "":
      content = <Dashboard customer={customer} />;
      break;
    case "orders": {
      const n = value ? Number(value) : 1;
      if (!Number.isInteger(n) || n < 1) notFound();
      const { orders, totalPages } = await backend.listOrders(customer.id, n, ORDERS_PER_PAGE);
      content = <Orders orders={orders} page={n} totalPages={totalPages} />;
      break;
    }
    case "view-order": {
      const order = value ? await backend.getOrder(customer.id, value) : null;
      active = "orders";
      content = order ? (
        <ViewOrder order={order} />
      ) : (
        <div className="woocommerce-error">
          Invalid order. <Link href="/my-account/" className="wc-forward">My account</Link>
        </div>
      );
      break;
    }
    case "downloads":
      content = <Downloads downloads={await backend.listDownloads(customer.id)} />;
      break;
    case "edit-address":
      content =
        value === "billing" || value === "shipping" ? (
          <AddressForm type={value} address={customer[value]} />
        ) : value ? (
          notFound()
        ) : (
          <Addresses customer={customer} />
        );
      break;
    case "edit-account":
      content = <DetailsForm customer={customer} />;
      break;
    case "customer-logout":
      content = <LogoutConfirm />;
      break;
    case "lost-password":
      redirect("/my-account/edit-account/");
    default:
      notFound();
  }

  return (
    <SiteShell page={{ ...page, bodyClass: `${page.bodyClass} logged-in` }}>
      <div className="woocommerce">
        <AccountNav active={active} />
        <div className="woocommerce-MyAccount-content">
          <div className="woocommerce-notices-wrapper"></div>
          {content}
        </div>
      </div>
    </SiteShell>
  );
}
