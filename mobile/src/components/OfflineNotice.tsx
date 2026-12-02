import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';

export default function OfflineNotice() {
  const { isOffline } = useApp();

  if (!isOffline) return null;

  return (
    <View style={styles.container}>
      <Ionicons name="cloud-offline-outline" size={18} color="#fde047" />
      <Text style={styles.text}>
        Đang ngoại tuyến: Hiển thị dữ liệu đã lưu trên máy. Kết nối mạng để đặt hàng hoặc đồng bộ.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#0f172a',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#0284c7',
  },
  text: {
    flex: 1,
    color: '#f8fafc',
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
  },
});
