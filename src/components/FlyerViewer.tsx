import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAccent } from '../lib/accent';
import { colors } from '../lib/theme';
import { Txt } from './ui';

/** Full-screen flyer/photo viewer. Swipe between images. */
export function FlyerViewer({ images, start, onClose, title }: { images: string[]; start: number; onClose: () => void; title: string }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { a } = useAccent();
  const [index, setIndex] = useState(start);

  return (
    <Modal visible animationType="fade" onRequestClose={onClose} transparent statusBarTranslucent>
      <View style={styles.bg}>
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          contentOffset={{ x: start * width, y: 0 }}
          onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        >
          {images.map((uri) => (
            <View key={uri} style={{ width, height, justifyContent: 'center' }}>
              <Image source={{ uri }} style={{ width, height: height * 0.8 }} contentFit="contain" transition={200} />
            </View>
          ))}
        </ScrollView>
        <View style={[styles.top, { paddingTop: insets.top + 10 }]}>
          <Txt weight="bold" size={15} numberOfLines={1} style={{ flex: 1 }}>{title}</Txt>
          <Pressable onPress={onClose} hitSlop={12} style={styles.close} accessibilityLabel="Close">
            <Ionicons name="close" size={22} color={colors.text} />
          </Pressable>
        </View>
        {images.length > 1 && (
          <View style={[styles.dots, { bottom: insets.bottom + 24 }]}>
            {images.map((u, i) => (
              <View key={u} style={[styles.dot, i === index && { backgroundColor: a, width: 22 }]} />
            ))}
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#000000F2' },
  top: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20 },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFFFFF1F', alignItems: 'center', justifyContent: 'center' },
  dots: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF55' },
});
