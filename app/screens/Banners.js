// app/screens/Banners.js
import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Modal,
  Clipboard,
  RefreshControl
} from 'react-native';
import he from 'he';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Image as ImageIcon,
  Eye,
  Copy,
  Share2,
  Download,
  ChartBar as BarChart3,
  TrendingUp,
  MousePointer as Click,
  Calendar,
  X,
  Code,
  Link,
  BarChart3 as BarChart,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../hooks/useLanguage';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import BannersContext from '../context/BannersContext';
import CampaignsContext from '../context/CampaignsContext';
import TransactionsContext from '../context/TransactionsContext';
import Screen from '../components/Screen';
import { AppHeader } from '../components/AppHeader';

const IMAGE_BASE_URL = 'http://194.163.190.233';

// Utility to extract image URLs from banner data
function extractBannerImage(banner) {
  if (!banner) return null;
  
  console.log('Processing banner:', banner.title);
  console.log('Banner data:', JSON.stringify(banner, null, 2));
  
  // Check if banner has image_url field (extension attribute)
  if (banner.image_url && Array.isArray(banner.image_url) && banner.image_url.length > 0) {
    const imageUrl = banner.image_url[0];
    console.log('Found image_url:', imageUrl);
    
    if (imageUrl.startsWith('http')) {
      return imageUrl.replace('https://194.163.190.233', IMAGE_BASE_URL);
    } else {
      return `${IMAGE_BASE_URL}/media/${imageUrl}`;
    }
  }
  
  // Fallback: try to extract from content if image_url is not available
  if (banner.content) {
    console.log('Extracting from content:', banner.content);
    
    // Step 1: Decode HTML entities
    const decodedContent = he.decode(he.decode(banner.content));
    console.log('Decoded content:', decodedContent);
    
    // Step 2: Try multiple regex patterns to match different formats
    const patterns = [
      /\{\{\s*media\s+url\s*=\s*"([^"]+)"\s*\}\}/gi,  // {{media url="path"}}
      /\{\{\s*media\s+url\s*=\s*'([^']+)'\s*\}\}/gi,  // {{media url='path'}}
      /<img[^>]+src\s*=\s*"\{\{\s*media\s+url\s*=\s*"([^"]+)"\s*\}\}"[^>]*>/gi, // <img src="{{media url="path"}}">
      /<img[^>]+src\s*=\s*"([^"]*\/media\/[^"]+)"[^>]*>/gi, // <img src="direct/media/path">
      /src\s*=\s*"([^"]*\/media\/[^"]+)"/gi, // any src="path/media/file"
    ];

    for (let i = 0; i < patterns.length; i++) {
      const regex = patterns[i];
      regex.lastIndex = 0; // Reset regex
      
      const matches = regex.exec(decodedContent);
      if (matches) {
        const relativePath = matches[1];
        console.log(`Pattern ${i + 1} matched:`, relativePath);
        
        let fullUrl;
        if (relativePath.startsWith('http')) {
          fullUrl = relativePath;
        } else if (relativePath.startsWith('/media/')) {
          fullUrl = `${IMAGE_BASE_URL}${relativePath}`;
        } else {
          fullUrl = `${IMAGE_BASE_URL}/media/${relativePath}`;
        }
        
        console.log('Generated URL from content:', fullUrl);
        return fullUrl;
      }
    }
  }
  
  console.log('No image found for banner');
  return null;
}

const Banners = () => {
  const { t } = useTranslation();
  const { isRTL } = useLanguage();
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [selectedBannerCode, setSelectedBannerCode] = useState('');
  const [modalType, setModalType] = useState('code'); // 'code' or 'link'
  const navigation = useNavigation();
  const { banners, loading, error, loadBanners } = useContext(BannersContext);
  const { transactions } = useContext(TransactionsContext);
  useFocusEffect(
    React.useCallback(() => {
      loadBanners && loadBanners();
    }, [])
  );
  const { campaigns } = useContext(CampaignsContext);
  const [refreshing, setRefreshing] = useState(false);

  // Function to calculate banner earnings from transactions
  const getBannerEarnings = (bannerId) => {
    const bannerTransactions = transactions.filter(
      tx => tx.type === 1 && tx.action === 'Banner Commission' && 
      tx.extra_content && JSON.parse(tx.extra_content).banner_id === String(bannerId)
    );
    
    const pending = bannerTransactions
      .filter(tx => String(tx.status) === '2')
      .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
    
    const earned = bannerTransactions
      .filter(tx => String(tx.status) === '3')
      .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
    
    return { pending, earned };
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadBanners();
    setRefreshing(false);
  };

  // Calculate dynamic banner stats
  const calculateBannerStats = () => {
    if (!Array.isArray(banners) || !Array.isArray(transactions)) {
      return [
        { title: t('banners.totalBanners'), value: '0', icon: ImageIcon, color: '#3B82F6' },
        { title: 'Orders', value: '0', icon: Eye, color: '#10B981' },
        { title: 'Clicks', value: '0', icon: Click, color: '#8B5CF6' },
        { title: 'Earnings', value: '0', icon: TrendingUp, color: '#F59E0B' },
      ];
    }

    // Total banners
    const totalBanners = banners.length;

    // Total orders (transactions with action "Banner Commission")
    const bannerTransactions = transactions.filter(tx => tx.action === 'Banner Commission');
    const totalOrders = bannerTransactions.length;

    // Total clicks (sum of all banner clicks)
    const totalClicks = banners.reduce((sum, banner) => sum + (banner.clicks || 0), 0);

    // Total earnings (completed transactions with action "Banner Commission")
    const completedBannerTransactions = bannerTransactions.filter(tx => String(tx.status) === '3');
    const totalEarnings = completedBannerTransactions.reduce((sum, tx) => sum + Number(tx.amount || 0), 0);

    return [
      { title: t('banners.totalBanners'), value: totalBanners.toString(), icon: ImageIcon, color: '#3B82F6' },
      { title: 'Orders', value: totalOrders.toString(), icon: Eye, color: '#10B981' },
      { title: 'Clicks', value: totalClicks.toLocaleString(), icon: Click, color: '#8B5CF6' },
      { title: 'Earnings', value: totalEarnings.toLocaleString(), icon: TrendingUp, color: '#F59E0B' },
    ];
  };

  const bannerStats = calculateBannerStats();

  // Simple Bar Chart Component
  const PerformanceChart = () => {
    if (!Array.isArray(banners) || banners.length === 0) {
      return (
        <View style={styles.chartPlaceholder}>
          <BarChart3 size={48} color="#CBD5E1" />
          <Text style={[styles.chartPlaceholderText, isRTL && styles.rtlText]}>
            No banner data available
          </Text>
        </View>
      );
    }

    // Get top 3 banners by total earnings
    const bannersWithEarnings = banners.map(banner => {
      const earnings = getBannerEarnings(banner.banner_id);
      return {
        ...banner,
        totalEarnings: earnings.pending + earnings.earned
      };
    });

    const topBanners = bannersWithEarnings
      .sort((a, b) => b.totalEarnings - a.totalEarnings)
      .slice(0, 3);

    if (topBanners.length === 0) {
      return (
        <View style={styles.chartPlaceholder}>
          <BarChart3 size={48} color="#CBD5E1" />
          <Text style={[styles.chartPlaceholderText, isRTL && styles.rtlText]}>
            No earnings data available
          </Text>
        </View>
      );
    }

    const maxEarnings = Math.max(...topBanners.map(b => b.totalEarnings), 1);

    return (
      <View style={styles.chartContainer}>
        <View style={styles.chartHeader}>
          <Text style={[styles.chartSubtitle, isRTL && styles.rtlText]}>
            Top 3 Performing Banners
          </Text>
        </View>
        
        {/* Summary Stats */}
        <View style={styles.summaryStats}>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryLabel, isRTL && styles.rtlText]}>Total Clicks:</Text>
            <Text style={[styles.summaryValue, isRTL && styles.rtlText]}>
              {banners.reduce((sum, banner) => sum + (banner.clicks || 0), 0).toLocaleString()}
            </Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryLabel, isRTL && styles.rtlText]}>Total Earnings:</Text>
            <Text style={[styles.summaryValue, isRTL && styles.rtlText]}>
              {banners.reduce((sum, banner) => {
                const earnings = getBannerEarnings(banner.banner_id);
                return sum + earnings.pending + earnings.earned;
              }, 0).toLocaleString()}
            </Text>
          </View>
        </View>
        
        {topBanners.map((banner, index) => {
          const earnings = getBannerEarnings(banner.banner_id);
          const totalEarnings = earnings.pending + earnings.earned;
          const percentage = maxEarnings > 0 ? (totalEarnings / maxEarnings) * 100 : 0;
          
          const colors = ['#3B82F6', '#10B981', '#F59E0B'];
          const medals = ['🥇', '🥈', '🥉'];
          
          return (
            <View key={banner.banner_id} style={styles.barRow}>
              <View style={styles.barLabel}>
                <Text style={styles.medalIcon}>{medals[index]}</Text>
                <Text style={[styles.barBannerName, isRTL && styles.rtlText]} numberOfLines={1}>
                  {banner.title}
                </Text>
              </View>
              
              <View style={styles.barContainer}>
                <View 
                  style={[
                    styles.bar, 
                    { 
                      width: `${percentage}%`,
                      backgroundColor: colors[index]
                    }
                  ]} 
                />
                <Text style={[styles.barValue, isRTL && styles.rtlText]}>
                  {totalEarnings.toLocaleString()}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    );
  };

  function getStatusColor(status) {
    switch (status) {
      case 'active':
        return '#10B981';
      case 'scheduled':
        return '#F59E0B';
      case 'paused':
        return '#64748B';
      case 'expired':
        return '#EF4444';
      default:
        return '#64748B';
    }
  }

  function copyBannerCode(code) {
    setSelectedBannerCode(code);
    setModalType('code');
    setShowCodeModal(true);
  }

  function copyBannerLink(link) {
    Clipboard.setString(link);
    Alert.alert(t('common.copied'), t('banners.copyLink'));
  }

  function copyToClipboard(text) {
    Clipboard.setString(text);  // Use Clipboard API to copy the string
    Alert.alert(t('common.copied'), modalType === 'code' ? t('banners.copyCode') : t('banners.copyLink'));  // Display a confirmation message
    setShowCodeModal(false);  // Close the modal after copying
  }

  function shareBanner(banner) {
    Alert.alert('Share Banner', `Sharing ${banner.name} banner`);
  }

  function downloadBanner(banner) {
    Alert.alert('Download', `Downloading ${banner.name} banner`);
  }

  function viewBannerAnalytics(bannerId) {
    Alert.alert(t('banners.analytics'), `Viewing analytics for banner ${bannerId}`);
  }

  return (
    <Screen style={[styles.container, isRTL && styles.rtlContainer]}>
      <AppHeader
        title="Banners"
        variant="gradient"
        showLogo={true}
        showActions={true}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
      >
        {/* Banner Stats - 2x2 Layout */}
        <View style={[styles.statsContainer, isRTL && styles.rtlStatsContainer]}>
          <View style={[styles.statsRow, isRTL && styles.rtlStatsRow]}>
            {bannerStats.slice(0, 2).map((stat, i) => (
              <View key={i} style={styles.statCard}>
                <View style={[styles.statIcon, { backgroundColor: `${stat.color}15` }]}>
                  <stat.icon size={20} color={stat.color} />
                </View>
                <Text style={[styles.statValue, isRTL && styles.rtlText]}>{stat.value}</Text>
                <Text style={[styles.statTitle, isRTL && styles.rtlText]}>{stat.title}</Text>
              </View>
            ))}
          </View>
          <View style={[styles.statsRow, isRTL && styles.rtlStatsRow]}>
            {bannerStats.slice(2, 4).map((stat, i) => (
              <View key={i + 2} style={styles.statCard}>
                <View style={[styles.statIcon, { backgroundColor: `${stat.color}15` }]}>
                  <stat.icon size={20} color={stat.color} />
                </View>
                <Text style={[styles.statValue, isRTL && styles.rtlText]}>{stat.value}</Text>
                <Text style={[styles.statTitle, isRTL && styles.rtlText]}>{stat.title}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Performance Chart */}
        <Text style={[styles.sectionTitle, isRTL && styles.rtlText]}>
          {t('banners.performanceOverview')}
        </Text>
        <View style={styles.chartCard}>
          <View style={[styles.chartHeader, isRTL && styles.rtlChartHeader]}>
            <Text style={[styles.chartTitle, isRTL && styles.rtlText]}>
              {t('banners.bannerPerformance')}
            </Text>
          </View>
          <PerformanceChart />
        </View>

        {/* Banner List */}
        <Text style={[styles.sectionTitle, isRTL && styles.rtlText]}>
          {t('banners.yourBanners')}
        </Text>
        {loading && <Text style={{ textAlign: 'center' }}>{t('common.loading')}</Text>}
        {error && <Text style={{ color: 'red', textAlign: 'center' }}>{error}</Text>}
        {Array.isArray(banners) && banners.map((banner, idx) => {
          const imageUrl = extractBannerImage(banner);
          const campaign = campaigns.find(c => c.campaign_id === banner.campaign_id);
          const bannerEarnings = getBannerEarnings(banner.banner_id);
          
          // Check if campaign is expired
          let isCampaignExpired = false;
          if (campaign && campaign.to_date) {
            const now = new Date();
            const expiryDate = new Date(campaign.to_date);
            now.setHours(0,0,0,0);
            expiryDate.setHours(0,0,0,0);
            const diffTime = expiryDate - now;
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            isCampaignExpired = diffDays < 0;
          }
          
          console.log('Banner:', banner.title, 'Image URL:', imageUrl);
          
          return (
            <TouchableOpacity
              key={banner.banner_id}
              style={styles.bannerCard}
              onPress={() => navigation.navigate('BannerDetails', { banner })}
            >
              {imageUrl ? (
                <Image 
                  source={{ uri: imageUrl }} 
                  style={styles.bannerImage}
                  onError={(error) => console.log('Image load error:', error)}
                  onLoad={() => console.log('Image loaded successfully:', imageUrl)}
                />
              ) : (
                <View style={[styles.bannerImage, styles.placeholderImage]}>
                  <ImageIcon size={32} color="#CBD5E1" />
                  <Text style={styles.placeholderText}>No Image</Text>
                </View>
              )}
              <View style={styles.bannerContent}>
                <View style={[styles.bannerHeader, isRTL && styles.rtlBannerHeader]}>
                  <View style={[styles.bannerInfo, isRTL && styles.rtlBannerInfo]}>
                    <Text style={[styles.bannerName, isRTL && styles.rtlText]}>
                      {banner.title}
                    </Text>
                    <Text style={[styles.bannerCampaign, isRTL && styles.rtlText]}>
                      {campaign ? campaign.name : ''}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: `${getStatusColor(isCampaignExpired ? 'expired' : 'active')}15` },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        { color: getStatusColor(isCampaignExpired ? 'expired' : 'active') },
                        isRTL && styles.rtlText,
                      ]}
                    >
                      {isCampaignExpired ? 'inactive' : 'active'}
                    </Text>
                  </View>
                </View>

                <View style={[styles.bannerMetrics, isRTL && styles.rtlBannerMetrics]}>
                  <View style={styles.metric}>
                    <Text style={[styles.metricValue, isRTL && styles.rtlText]}>
                      {(banner.clicks ?? 0).toLocaleString()}
                    </Text>
                    <Text style={[styles.metricLabel, isRTL && styles.rtlText]}>
                      clicks
                    </Text>
                  </View>
                  <View style={styles.metric}>
                    <Text style={[styles.metricValue, isRTL && styles.rtlText]}>
                      {bannerEarnings.pending.toLocaleString()}
                    </Text>
                    <Text style={[styles.metricLabel, isRTL && styles.rtlText]}>
                      pending
                    </Text>
                  </View>
                  <View style={styles.metric}>
                    <Text style={[styles.metricValue, isRTL && styles.rtlText]}>
                      {bannerEarnings.earned.toLocaleString()}
                    </Text>
                    <Text style={[styles.metricLabel, isRTL && styles.rtlText]}>
                      earnings
                    </Text>
                  </View>
                </View>

                <View style={[styles.bannerActions, isRTL && styles.rtlBannerActions]}>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => copyBannerLink(banner.link || banner.banner_link || banner.directLink)}
                  >
                    <Link size={16} color="#10B981" />
                    <Text style={[styles.actionButtonText, isRTL && styles.rtlText]}>
                      {t('banners.getLink')}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}

        {/* Code/Link Modal */}
        <Modal
          visible={showCodeModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowCodeModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, isRTL && styles.rtlModal]}>
              <View style={[styles.modalHeader, isRTL && styles.rtlModalHeader]}>
                <Text style={[styles.modalTitle, isRTL && styles.rtlText]}>
                  {modalType === 'code' ? t('banners.bannerCode') : t('banners.bannerLink')}
                </Text>
                <TouchableOpacity onPress={() => setShowCodeModal(false)}>
                  <X size={24} color="#64748B" />
                </TouchableOpacity>
              </View>
              <View style={styles.modalBody}>
                <Text style={[styles.modalLabel, isRTL && styles.rtlText]}>
                  {modalType === 'code' ? t('banners.copyCode') : t('banners.copyLink')}
                </Text>
                <ScrollView style={styles.codeContainer}>
                  <Text style={[styles.codeText, isRTL && styles.rtlText]}>
                    {selectedBannerCode}
                  </Text>
                </ScrollView>
              </View>
              <View style={styles.modalFooter}>
                <TouchableOpacity
                  style={styles.copyButton}
                  onPress={() => copyToClipboard(selectedBannerCode)}
                >
                  <Copy size={16} color="#FFF" />
                  <Text style={[styles.copyButtonText, isRTL && styles.rtlText]}>
                    {modalType === 'code' ? t('banners.copyCode') : t('banners.copyLink')}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100, // Added padding to ensure content is not cut off by tab bar
  },
  statsContainer: {
    paddingHorizontal: 20,
    marginBottom: 32,
    marginTop: 16,
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 4,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
    fontFamily: 'Inter-Bold',
    marginBottom: 4,
  },
  statTitle: {
    fontSize: 12,
    color: '#64748B',
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
    fontFamily: 'Inter-Bold',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  chartCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginHorizontal: 20,
    marginBottom: 32,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    fontFamily: 'Inter-Bold',
  },
  chartButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chartButtonText: {
    fontSize: 12,
    color: '#64748B',
    fontFamily: 'Inter-Medium',
    marginLeft: 4,
  },
  chartPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 120,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
  },
  chartPlaceholderText: {
    fontSize: 14,
    color: '#94A3B8',
    fontFamily: 'Inter-Regular',
    marginTop: 8,
  },
  chartContainer: {
    paddingTop: 8,
  },
  chartHeader: {
    marginBottom: 16,
  },
  chartSubtitle: {
    fontSize: 14,
    color: '#64748B',
    fontFamily: 'Inter-Medium',
  },
  chartRow: {
    marginBottom: 16,
  },
  chartRowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  chartBannerName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
    fontFamily: 'Inter-SemiBold',
    flex: 1,
  },
  chartBannerRank: {
    fontSize: 12,
    color: '#64748B',
    fontFamily: 'Inter-Medium',
    fontWeight: '600',
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  metricLabel: {
    fontSize: 12,
    color: '#64748B',
    fontFamily: 'Inter-Medium',
    width: 60,
  },
  metricValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0F172A',
    fontFamily: 'Inter-SemiBold',
    width: 50,
    textAlign: 'right',
    marginRight: 8,
  },
  metricBarContainer: {
    flex: 1,
    height: 6,
    backgroundColor: '#F1F5F9',
    borderRadius: 3,
    overflow: 'hidden',
  },
  metricBar: {
    height: '100%',
    borderRadius: 3,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  barLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 120,
    marginRight: 12,
  },
  medalIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  barBannerName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
    fontFamily: 'Inter-SemiBold',
    flex: 1,
  },
  barContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  bar: {
    height: 24,
    borderRadius: 12,
    marginRight: 12,
  },
  barValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
    fontFamily: 'Inter-SemiBold',
    minWidth: 50,
    textAlign: 'right',
  },
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#64748B',
    fontFamily: 'Inter-Medium',
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    fontFamily: 'Inter-Bold',
  },
  bannersList: {
    paddingHorizontal: 20,
    marginBottom: 32,
  },
  bannerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  bannerImage: {
    width: '100%',
    height: 120,
  },
  placeholderImage: {
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 12,
    color: '#94A3B8',
    fontFamily: 'Inter-Regular',
    marginTop: 4,
  },
  bannerContent: {
    padding: 16,
  },
  bannerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  bannerInfo: {
    flex: 1,
  },
  bannerName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    fontFamily: 'Inter-Bold',
    marginBottom: 4,
  },
  bannerCampaign: {
    fontSize: 14,
    color: '#64748B',
    fontFamily: 'Inter-Regular',
  },
  statusBadge: {
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginLeft: 8,
  },
  statusText: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    textTransform: 'capitalize',
  },
  bannerDetails: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  bannerDetail: {
    marginRight: 24,
  },
  bannerDetailLabel: {
    fontSize: 12,
    color: '#64748B',
    fontFamily: 'Inter-Regular',
    marginBottom: 2,
  },
  bannerDetailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
    fontFamily: 'Inter-SemiBold',
  },
  bannerMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  metric: {
    alignItems: 'center',
  },
  metricValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    fontFamily: 'Inter-Bold',
  },
  metricLabel: {
    fontSize: 12,
    color: '#64748B',
    fontFamily: 'Inter-Regular',
  },
  bannerActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  actionButtonText: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    marginLeft: 4,
    color: '#64748B',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    width: '90%',
    maxWidth: 400,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
    fontFamily: 'Inter-Bold',
  },
  modalBody: {
    padding: 20,
  },
  modalLabel: {
    fontSize: 16,
    color: '#64748B',
    fontFamily: 'Inter-Regular',
    marginBottom: 12,
  },
  codeContainer: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    height: 200,
  },
  codeScrollView: {
    padding: 12,
  },
  codeText: {
    fontSize: 12,
    color: '#0F172A',
    fontFamily: 'Inter-Regular',
    lineHeight: 18,
  },
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3B82F6',
    borderRadius: 12,
    paddingVertical: 12,
  },
  copyButtonText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontFamily: 'Inter-Medium',
    marginLeft: 8,
  },
  // RTL styles
  rtlContainer: {
    writingDirection: 'rtl',
  },
  rtlText: {
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  rtlStatsContainer: {
    // RTL support for 2x2 grid layout
  },
  rtlStatsRow: {
    flexDirection: 'row-reverse',
  },
  rtlChartHeader: {
    flexDirection: 'row-reverse',
  },
  rtlBannerHeader: {
    flexDirection: 'row-reverse',
  },
  rtlBannerInfo: {
    alignItems: 'flex-end',
  },
  rtlBannerDetails: {
    flexDirection: 'row-reverse',
  },
  rtlBannerMetrics: {
    flexDirection: 'row-reverse',
  },
  rtlBannerActions: {
    flexDirection: 'row-reverse',
  },
  rtlModal: {
    // Removed invalid 'direction: rtl' property
  },
  rtlModalHeader: {
    flexDirection: 'row-reverse',
  },
});

export default Banners;
