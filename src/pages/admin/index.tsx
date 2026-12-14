import type { GetServerSideProps } from "next";

// The sign-in for the admin area is on the dashboard page. This address only forwards there.
export const getServerSideProps: GetServerSideProps = async () => ({
  redirect: { destination: "/admin/dashboard", permanent: false },
});

export default function AdminIndexRedirect() {
  return null;
}
