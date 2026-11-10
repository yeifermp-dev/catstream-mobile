import { useLocalSearchParams, useRouter, type Href } from 'expo-router';

import { eventDetailHref, eventIdFromRouteParam } from '../../screens/eventRoutes';
import { EventsScreen } from '../../screens/EventsScreen';

function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default function EventsRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ eventId?: string | string[]; cameraId?: string }>();
  const eventId = eventIdFromRouteParam(params.eventId);
  return (
    <EventsScreen
      focus={{ eventId: eventId || undefined, cameraId: one(params.cameraId) }}
      onOpenEvent={(id) => {
        router.push(eventDetailHref(id) as Href);
      }}
    />
  );
}
