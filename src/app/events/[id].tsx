import { useLocalSearchParams, useRouter } from 'expo-router';

import { EventDetailScreen } from '../../screens/EventDetailScreen';
import { eventIdFromRouteParam } from '../../screens/eventRoutes';

export default function EventDetailRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  return (
    <EventDetailScreen eventId={eventIdFromRouteParam(params.id)} onBack={() => router.back()} />
  );
}
