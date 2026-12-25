"use client";
import { useEffect, useState } from "react";
import { DOW, TODAY, monthDay } from "@/lib/dates";

/** Phone top bar: "Thu, Dec 24". Rendered after mount, since the server can't know the visitor's day. */
export default function TopDate() {
  const [label, setLabel] = useState("");
  useEffect(() => setLabel(`${DOW[TODAY.getDay()]}, ${monthDay(TODAY)}`), []);
  return <span className="top-date">{label}</span>;
}
