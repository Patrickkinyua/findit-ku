import React, { useState } from 'react';
import { View, Image, ScrollView } from 'react-native';
import { T, useT } from './ui';
import { Dot } from './motion';

export function Gallery({ urls }) {
  const t = useT(), [width, setWidth] = useState(0), [page, setPage] = useState(0);
  return <View style={{ gap:8 }} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
    <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={16} onScroll={e => width && setPage(Math.round(e.nativeEvent.contentOffset.x / width))}>
      {urls.map((uri, i) => <Image key={uri} accessibilityLabel={`Photo ${i + 1} of ${urls.length}`} source={{ uri }} resizeMode="contain" style={{ width, height:width, borderRadius:16 }} />)}
    </ScrollView>
    {urls.length > 1 && <><View style={{ flexDirection:'row', justifyContent:'center', gap:8 }}>{urls.map((u, i) => <Dot key={u} active={i === page} color={t.pri} idle={t.sub + '55'} />)}</View>
      <T v="mono" style={{ textAlign:'center' }}>{page + 1} / {urls.length}</T></>}
  </View>;
}
