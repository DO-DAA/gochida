import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { theme } from '../theme';
import { askMessage, compareQuotes, extras, parsePrice, unknowns, won } from '../logic/quotes';
import type { Quote } from '../logic/request';
import { Button, Tap, TextButton } from './Tap';

const YES_NO = [{ value: true, label: '포함' }, { value: false, label: '따로' }, { value: null, label: '모름' }] as const;
const MONTHS = [{ value: 0, label: '없음' }, { value: 3, label: '3개월' }, { value: 6, label: '6개월' }, { value: 12, label: '1년' }, { value: null, label: '모름' }] as const;

function Pick<T extends boolean | number | null>({ label, options, value, onChange }: { label: string; options: readonly { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={styles.pick} role="radiogroup" aria-label={label}>
      <Text style={styles.pickLabel}>{label}</Text>
      <View style={styles.pickOptions}>
        {options.map((o) => (
          <Tap key={o.label} role="radio" aria-checked={o.value === value} onPress={() => onChange(o.value)} style={styles.choice}>
            <Text style={[styles.choiceText, o.value === value && styles.chosenText]}>{o.label}</Text>
          </Tap>
        ))}
      </View>
    </View>
  );
}

function QuoteForm({ quote, onSave, onRemove, onCancel }: { quote?: Quote; onSave: (q: Quote) => void; onRemove?: () => void; onCancel: () => void }) {
  const [name, setName] = useState(quote?.name ?? '');
  const [price, setPrice] = useState(quote ? String(quote.price) : '');
  const [parts, setParts] = useState<boolean | null>(quote?.parts ?? null);
  const [trip, setTrip] = useState<boolean | null>(quote?.trip ?? null);
  const [warranty, setWarranty] = useState<number | null>(quote?.warranty ?? null);
  const amount = parsePrice(price);
  const ready = !!name.trim() && amount > 0;
  return (
    <View style={styles.form}>
      <TextInput value={name} onChangeText={setName} placeholder="업체나 기사 이름" aria-label="업체나 기사 이름" placeholderTextColor={theme.colors.sub} style={styles.input} maxLength={30} />
      <View style={styles.priceRow}>
        <TextInput
          value={price}
          onChangeText={(t) => setPrice(t.replace(/[^\d.,]/g, '').slice(0, 12))}
          placeholder="금액"
          aria-label="금액(만 원)"
          placeholderTextColor={theme.colors.sub}
          inputMode="decimal"
          style={[styles.input, { flex: 1 }]}
        />
        <Text style={styles.unit}>만 원</Text>
      </View>
      <Text role="status" style={styles.read}>{!price ? '' : amount ? won(amount) : '금액을 숫자로 적어 주세요.'}</Text>
      <Pick label="부품값" options={YES_NO} value={parts} onChange={setParts} />
      <Pick label="출장비" options={YES_NO} value={trip} onChange={setTrip} />
      <Pick label="보증 기간" options={MONTHS} value={warranty} onChange={setWarranty} />
      <View style={{ height: 16 }} />
      <Button title="견적 저장" disabled={!ready} onPress={() => onSave({ id: quote?.id ?? Date.now().toString(36), name: name.trim(), price: amount, parts, trip, warranty })} />
      <View style={styles.formActions}>
        <TextButton title="닫기" onPress={onCancel} />
        {onRemove && <TextButton title="이 견적 지우기" danger onPress={onRemove} />}
      </View>
    </View>
  );
}

const describe = (q: Quote) => {
  const known = [
    extras(q).length ? `${extras(q).join(', ')} 따로` : '',
    q.warranty ? `보증 ${q.warranty === 12 ? '1년' : `${q.warranty}개월`}` : q.warranty === 0 ? '보증 없음' : '',
    unknowns(q).length ? `${unknowns(q).join(', ')} 모름` : '',
  ].filter(Boolean);
  return known.join(' / ') || '부품값, 출장비 포함';
};

/** 실제로 받은 견적을 적어 같은 기준으로 비교함 */
export function Quotes({ quotes, onChange, onCopy }: { quotes: Quote[]; onChange: (q: Quote[]) => void; onCopy: (text: string) => void }) {
  const [editing, setEditing] = useState<string | null>(null);
  const close = () => setEditing(null);
  const sorted = [...quotes].sort((a, b) => a.price - b.price);
  return (
    <View>
      {!!quotes.length && <Text style={styles.verdict}>{compareQuotes(quotes)}</Text>}
      {sorted.map((q) => (editing === q.id ? (
        <QuoteForm
          key={q.id}
          quote={q}
          onCancel={close}
          onSave={(n) => { onChange(quotes.map((x) => (x.id === n.id ? n : x))); close(); }}
          onRemove={() => { onChange(quotes.filter((x) => x.id !== q.id)); close(); }}
        />
      ) : (
        <View key={q.id} style={styles.quote}>
          <Tap disabled={editing !== null} onPress={() => setEditing(q.id)} aria-label={`${q.name} 견적 고치기`}>
            <View style={styles.quoteHead}>
              <Text style={[styles.name, { flex: 1 }]}>{q.name}</Text>
              <Text style={styles.name}>{won(q.price)}</Text>
            </View>
            <Text style={styles.detail}>{describe(q)}</Text>
          </Tap>
          {!!askMessage(q) && <TextButton title="물어볼 말 복사" onPress={() => onCopy(askMessage(q))} />}
        </View>
      )))}
      {editing === 'new'
        ? <QuoteForm onCancel={close} onSave={(q) => { onChange([...quotes, q]); close(); }} />
        : <TextButton title={quotes.length ? '견적 더 적기' : '받은 견적 적기'} onPress={() => setEditing('new')} />}
    </View>
  );
}

const styles = StyleSheet.create({
  verdict: { ...theme.type.strong, color: theme.colors.ink, marginBottom: 8 },
  quote: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: theme.colors.line },
  quoteHead: { flexDirection: 'row', gap: 16 },
  name: { ...theme.type.strong, color: theme.colors.ink },
  detail: { ...theme.type.small, color: theme.colors.sub },
  form: { backgroundColor: theme.colors.paper, borderRadius: theme.radius, padding: 20, marginVertical: 12 },
  input: { ...theme.type.body, color: theme.colors.ink, minHeight: 50, borderBottomWidth: 1, borderBottomColor: theme.colors.sub, paddingHorizontal: 0 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  read: { ...theme.type.small, color: theme.colors.sub, minHeight: 22, marginTop: 6 },
  unit: { ...theme.type.body, color: theme.colors.ink },
  pick: { marginTop: 8 },
  pickLabel: { ...theme.type.small, color: theme.colors.sub },
  pickOptions: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20 },
  choice: { minHeight: 44, minWidth: 32, justifyContent: 'center' },
  choiceText: { ...theme.type.body, color: theme.colors.sub, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  chosenText: { color: theme.colors.accent, fontWeight: '700', borderBottomColor: theme.colors.accent },
  formActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
});
