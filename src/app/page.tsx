// Home. The view lives in src/app/components/home/.
import { Suspense } from "react";
import Home from "./components/home/Home";
import HomeSkeleton from "./components/home/HomeSkeleton";

export default function HomePage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <Home />
    </Suspense>
  );
}
