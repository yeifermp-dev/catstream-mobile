import { useLocalSearchParams, useRouter } from 'expo-router';

import { EventDetailScreen } from '../../features/events/EventDetailScreen';
import { eventIdFromRouteParam } from '../../features/events/eventRoutes';

export default function EventDetailRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  return (
    <EventDetailScreen eventId={eventIdFromRouteParam(params.id)} onBack={() => router.back()} />
  );
}
