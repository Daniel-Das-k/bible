import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { keyText, passageRef } from '@/data/content';
import type { Quiz } from '@/feed/engine';
import { haptic } from '@/lib/feedback';
import { useApp } from '@/lib/store';
import { makeStyles, useColors } from '@/theme/theme';
import { fonts, layout } from '@/theme/tokens';

import { Icon } from '../icon';

export function QuizCard({ quiz }: { quiz: Quiz }) {
  const colors = useColors();
  const styles = useStyles();
  const translation = useApp((s) => s.translation);
  const [choice, setChoice] = useState<string | null>(null);
  const answered = choice !== null;
  const correct = choice === quiz.answer;

  const choose = (option: string) => {
    if (answered) return;
    setChoice(option);
    useApp.getState().answerQuiz(option === quiz.answer);
    if (option === quiz.answer) haptic.success();
    else haptic.error();
  };

  const keyRef = quiz.type === 'book' ? { ...quiz.passage, from: quiz.passage.key, to: quiz.passage.key } : null;

  return (
    <>
      <Text style={styles.question}>
        {quiz.type === 'book' ? 'Which book is this from?' : `Which Name of God means “${quiz.prompt}”?`}
      </Text>
      {quiz.type === 'book' && <Text style={styles.quote}>{keyText(quiz.passage, translation)}</Text>}
      {quiz.type === 'name' && <Text style={styles.original}>{quiz.original}</Text>}

      <View style={styles.options}>
        {quiz.options.map((option) => {
          const isAnswer = option === quiz.answer;
          const state = !answered ? 'idle' : isAnswer ? 'right' : option === choice ? 'wrong' : 'dim';
          return (
            <Pressable
              key={option}
              onPress={() => choose(option)}
              style={({ pressed }) => [
                styles.option,
                state === 'right' && { borderColor: colors.right },
                state === 'wrong' && { borderColor: colors.wrong },
                { opacity: state === 'dim' ? 0.35 : pressed ? 0.7 : 1 },
              ]}>
              <Text style={[styles.optionText, state === 'right' && { color: colors.right }, state === 'wrong' && { color: colors.wrong }]}>
                {option}
              </Text>
              {state === 'right' && <Icon name="check" size={18} color={colors.right} strokeWidth={2.4} />}
              {state === 'wrong' && <Icon name="x" size={18} color={colors.wrong} strokeWidth={2.4} />}
            </Pressable>
          );
        })}
      </View>

      {answered && (
        <Animated.Text entering={FadeIn.duration(300)} style={styles.result}>
          {correct ? 'Correct. ' : `It’s ${quiz.answer}. `}
          {keyRef ? passageRef(keyRef) : ''}
        </Animated.Text>
      )}
    </>
  );
}

const useStyles = makeStyles((colors) => ({
  question: { fontFamily: fonts.uiMedium, fontSize: 24, lineHeight: 30, letterSpacing: -0.3, color: colors.text },
  quote: { fontFamily: fonts.read, fontSize: 18, lineHeight: 27, color: colors.read, marginTop: 16 },
  original: { fontSize: 40, lineHeight: 64, color: colors.gold, marginTop: 10, textAlign: 'right' },
  options: { gap: 10, marginTop: 28 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 52,
    borderRadius: layout.radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 16,
  },
  optionText: { fontFamily: fonts.uiMedium, fontSize: 16, color: colors.text },
  result: { fontFamily: fonts.ui, fontSize: 14, color: colors.quiet, marginTop: 18 },
}));
