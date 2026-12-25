import type { Metadata } from "next";
import { Suspense } from "react";
import ClubView from "../../components/event/ClubView";

type Props = { params: Promise<{ handle: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params;
  return { title: `@${decodeURIComponent(handle)} · UW Upnext` };
}

// Club page: /club/<account>. The view reads ?event= (useSearchParams), so it sits inside Suspense.
export default async function ClubPage({ params }: Props) {
  const { handle } = await params;
  return (
    <Suspense fallback={null}>
      <ClubView account={decodeURIComponent(handle)} />
    </Suspense>
  );
}
