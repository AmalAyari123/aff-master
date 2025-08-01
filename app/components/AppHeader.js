// app/components/AppHeader.js
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Bell, Menu } from 'lucide-react-native';
import { router } from 'expo-router';
import WamiaLogo from './WamiaLogo';

export function AppHeader({
  title = 'Dashboard',
  showLogo = true,
  showActions = true,
  variant = 'default',
  onMenuPress,
}) {
  const [selectedCampaign, setSelectedCampaign] = useState(null);

  const renderHeaderContent = () => (
    <View style={styles.headerContent}>
      <View style={styles.headerLeft}>
        {onMenuPress && (
          <TouchableOpacity
            style={styles.menuButton}
            onPress={onMenuPress}
          >
            <Menu
              size={24}
              color={variant === 'gradient' ? '#FFFFFF' : '#2C3E50'}
            />
          </TouchableOpacity>
        )}
        {showLogo && (
          <WamiaLogo size="medium" showText={false} style={styles.logo} />
        )}
        {title && (
          <Text
            style={[
              styles.headerTitle,
              variant === 'gradient' && styles.gradientText,
            ]}
          >
            {title}
          </Text>
        )}
      </View>

      {showActions && (
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.notificationButton}>
            <Bell
              size={20}
              color={variant === 'gradient' ? '#FFFFFF' : '#2C3E50'}
            />
            <View style={styles.notificationBadge}>
              <Text style={styles.badgeText}>3</Text>
            </View>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  if (variant === 'gradient') {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <StatusBar
          barStyle="light-content"
          backgroundColor="transparent"
          translucent
        />
        <LinearGradient
          colors={['#2C3E50', '#34495E']}
          style={styles.gradientHeader}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          {renderHeaderContent()}
        </LinearGradient>
      </SafeAreaView>
    );
  }

  if (variant === 'transparent') {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <StatusBar
          barStyle="dark-content"
          backgroundColor="transparent"
          translucent
        />
        <View
          style={[styles.transparentHeader, { backgroundColor: 'transparent' }]}
        >
          {renderHeaderContent()}
        </View>
      </SafeAreaView>
    );
  }

  // default
  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#2C3E50"
      />
      <View
        style={[styles.defaultHeader, { backgroundColor: '#2C3E50' }]}
      >
        {renderHeaderContent()}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: 'transparent',
  },
  defaultHeader: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#34495E',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  gradientHeader: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    shadowColor: '#2C3E50',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  transparentHeader: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  menuButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  logo: {
    marginRight: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    fontFamily: 'Inter-Bold',
    color: '#FFFFFF',
  },
  gradientText: {
    color: '#FFFFFF',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  notificationButton: {
    position: 'relative',
    borderRadius: 12,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  notificationBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E74C3C',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  badgeText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
  },
});

export default AppHeader;
