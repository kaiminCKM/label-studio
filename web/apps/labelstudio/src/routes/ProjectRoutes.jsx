import { useRoutesMap } from "../providers/RoutesProvider";
import { resolveRoutes } from "../utils/routeHelpers";
import { RouteTransition } from "../components/AppShell/RouteTransition";
import { RouteWithStaticFallback } from "./RouteWithStaticFallback";

export const ProjectRoutes = ({ content }) => {
  const routes = useRoutesMap();
  const resolvedRoutes = resolveRoutes(routes, { content });

  return resolvedRoutes ? (
    <RouteTransition>
      <RouteWithStaticFallback path="/">{resolvedRoutes}</RouteWithStaticFallback>
    </RouteTransition>
  ) : null;
};
