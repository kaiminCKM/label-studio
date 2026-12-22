import { Suspense, useEffect, useRef, useState } from "react";
import { Spinner } from "@humansignal/ui";
import { useFixedLocation } from "../../providers/RoutesProvider";

const ROUTE_PROGRESS_DURATION = 300;

export const RouteTransition = ({ children }) => {
  const location = useFixedLocation();
  const firstRender = useRef(true);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }

    setPending(true);
    const timer = window.setTimeout(() => setPending(false), ROUTE_PROGRESS_DURATION);
    return () => window.clearTimeout(timer);
  }, [location.pathname]);

  return (
    <>
      <div
        className={`lsf-app-shell-route-progress${pending ? " lsf-app-shell-route-progress_visible" : ""}`}
        aria-hidden="true"
      />
      <Suspense
        fallback={
          <div className="lsf-app-shell-page-fallback">
            <Spinner size="medium" label="页面加载中" />
          </div>
        }
      >
        {children}
      </Suspense>
    </>
  );
};
