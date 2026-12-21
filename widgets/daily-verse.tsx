import { Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground } from '@expo/ui/swift-ui/modifiers';
import { createWidget } from 'expo-widgets';
import { PlatformColor } from 'react-native';

type Props = { text: string; reference: string };

/**
 * The verse of the day on the home screen. Widget code runs in its own small runtime:
 * no hooks, no state, nothing imported from the rest of the app.
 */
const DailyVerse = (props: Props) => {
  'widget';
  return (
    <VStack modifiers={[containerBackground(PlatformColor('systemBackground'), 'widget')]}>
      <Text>{props.text}</Text>
      <Text>{props.reference}</Text>
    </VStack>
  );
};

export default createWidget('DailyVerse', DailyVerse, { text: 'Open Scarlet Thread for today’s verse.', reference: '' });
