import { signOut } from "@/app/admin/login/actions";
import { login } from "@/content/login";

/** Local extension: ends the admin session. */
export function SignOutButton() {
  return <form action={signOut}><button type="submit" className="tl-signout">{login.signOut}</button></form>;
}
