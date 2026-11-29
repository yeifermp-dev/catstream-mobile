import { useLocalSearchParams, useRouter, type Href } from 'expo-router';

import { EventsScreen } from '../../features/events/EventsScreen';
import { eventDetailHref, eventIdFromRouteParam, firstSearchParam } from '../../features/events/eventRoutes';

export default function EventsRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ eventId?: string | string[]; cameraId?: string }>();
  const eventId = eventIdFromRouteParam(params.eventId);
  return (
    <EventsScreen
      focus={{ eventId: eventId || undefined, cameraId: firstSearchParam(params.cameraId) }}
      onOpenEvent={(id) => {
        router.push(eventDetailHref(id) as Href);
      }}
    />
  );
}
