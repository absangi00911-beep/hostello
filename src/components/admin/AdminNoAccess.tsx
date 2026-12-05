import { AdminEmpty, AdminPage } from "./AdminPage";

/** Shown inside the admin shell when this admin's tier cannot open the page they asked for. */
export function AdminNoAccess({ hasTier }: { hasTier: boolean }) {
  return (
    <AdminPage
      description={
        hasTier
          ? "Your admin role does not include this section."
          : "This account is an admin, but no permission tier has been assigned to it yet."
      }
      title={hasTier ? "Not available for your role" : "No admin role assigned"}
    >
      <AdminEmpty
        hint="Ask a Super admin if you need access to this section."
        title={hasTier ? "You can use the sections in the menu." : "You can't use any admin sections yet."}
      />
    </AdminPage>
  );
}
