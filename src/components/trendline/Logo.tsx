import Image from "next/image";
import Link from "next/link";
import type { LogoProps } from "./types";

/** The site's square logo (public/logo-square.png). `size` is its width in pixels; CSS may set another. */
export function Logo({ name = "", size = 96, href = "/" }: LogoProps) {
  const img = <Image src="/logo-square.png" alt={name} width={108} height={105} style={{ width: size, height: "auto" }} loading="eager" />;
  return href === false ? <span className="tl-logo">{img}</span> : <Link className="tl-logo" href={href}>{img}</Link>;
}
