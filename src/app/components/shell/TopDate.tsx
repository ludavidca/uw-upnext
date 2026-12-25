"use client";
import { useSyncExternalStore } from "react";
import { DOW, TODAY, monthDay } from "@/lib/dates";

const LABEL = `${DOW[TODAY.getDay()]}, ${monthDay(TODAY)}`;
const noop = () => () => {};

/** Phone top bar: "Thu, Dec 24". Empty on the server, since it can't know the visitor's day. */
export default function TopDate() {
  const label = useSyncExternalStore(noop, () => LABEL, () => "");
  return <span className="top-date">{label}</span>;
}
