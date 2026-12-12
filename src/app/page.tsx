import { redirect } from "next/navigation";

export default function Landing() {
  // The proxy sends logged-out visitors from /home to /login.
  redirect("/home");
}
