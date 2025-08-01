import React, { useState, useContext } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert, Dimensions } from 'react-native';
import { ArrowLeft, Share2, Copy, Eye, TrendingUp, ChartBar as BarChart3, Calendar, Download, Code, Link, X, Image as ImageIcon, CircleCheck as CheckCircle, CircleArrowUp as ArrowUpCircle, CircleArrowDown as ArrowDownCircle } from 'lucide-react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { SwiperFlatList } from 'react-native-swiper-flatlist';
import CampaignsContext from '../context/CampaignsContext';
import TransactionsContext from '../context/TransactionsContext';
import he from 'he';
import Screen from '../components/Screen';
import * as MediaLibrary from 'expo-media-library';
import * as FileSystem from 'expo-file-system';
import * as Clipboard from 'expo-clipboard';

// Constants
const IMAGE_BASE_URL = 'http://194.163.190.233';

// Utility to extract all image URLs from banner data
function extractBannerImages(banner) {
  if (!banner) return [];
  
  console.log('Processing banner:', banner.title);
  console.log('Banner data:', JSON.stringify(banner, null, 2));
  
  const images = [];
  
  // Check if banner has image_url field (extension attribute)
  if (banner.image_url && Array.isArray(banner.image_url) && banner.image_url.length > 0) {
    banner.image_url.forEach(imageUrl => {
      console.log('Found image_url:', imageUrl);
      
      if (imageUrl.startsWith('http')) {
        images.push(imageUrl.replace('http://194.163.190.233', IMAGE_BASE_URL).replace('http://194.163.190.233', IMAGE_BASE_URL));
      } else {
        images.push(`${IMAGE_BASE_URL}/media/${imageUrl}`);
      }
    });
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

    patterns.forEach((regex, index) => {
      let matches;
      regex.lastIndex = 0; // Reset regex
      
      while ((matches = regex.exec(decodedContent))) {
        const relativePath = matches[1];
        console.log(`Pattern ${index + 1} matched:`, relativePath);
        
        let fullUrl;
        if (relativePath.startsWith('http')) {
          fullUrl = relativePath.replace('http://194.163.190.233', IMAGE_BASE_URL).replace('http://194.163.190.233', IMAGE_BASE_URL);
        } else if (relativePath.startsWith('/media/')) {
          fullUrl = `${IMAGE_BASE_URL}${relativePath}`;
        } else {
          fullUrl = `${IMAGE_BASE_URL}/media/${relativePath}`;
        }
        
        console.log('Generated URL from content:', fullUrl);
        if (!images.includes(fullUrl)) {
          images.push(fullUrl);
        }
      }
    });
  }
  
  console.log('Final extracted images:', images);
  return images;
}

const { width } = Dimensions.get('window');

const BannerDetails = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const banner = route.params?.banner;
  const { campaigns } = useContext(CampaignsContext);
  const { transactions, loadTransactions } = useContext(TransactionsContext);

  if (!banner) {
    return (
      <View style={styles.centered}>
        <Text>Banner not found.</Text>
      </View>
    );
  }

  const campaign = campaigns.find(c => c.campaign_id === banner.campaign_id);
  const imageUrls = extractBannerImages(banner);

  // Calculate days left until campaign expires (same logic as CampaignDetails.js)
  let expirySentence = '';
  let isExpired = false;
  if (campaign && campaign.to_date) {
    const now = new Date();
    const expiryDate = new Date(campaign.to_date);
    // Zero out time for accurate day diff
    now.setHours(0,0,0,0);
    expiryDate.setHours(0,0,0,0);
    const diffTime = expiryDate - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays > 0) {
      expirySentence = `This banner's campaign expires in ${diffDays} day${diffDays > 1 ? 's' : ''}.`;
    } else if (diffDays === 0) {
      expirySentence = `This banner's campaign expires today.`;
    } else {
      expirySentence = `This banner's campaign has expired.`;
      isExpired = true;
    }
  }

  // Filter transactions for this banner
  const bannerTransactions = transactions.filter(
    tx => tx.type === 1 && tx.action === 'Banner Commission' && 
    tx.extra_content && JSON.parse(tx.extra_content).banner_id === String(banner.banner_id)
  );

  // Helper functions for transaction handling
  function getTransactionIcon(type) {
    if (type === 1) return ArrowUpCircle;
    if (type === 2) return ArrowDownCircle;
    return CheckCircle;
  }

  function getTransactionColor(type) {
    if (type === 1) return '#10B981';
    if (type === 2) return '#3B82F6';
    return '#64748B';
  }

  function getStatusColor(status) {
    if (status === 3) return '#10B981';
    if (status === 2) return '#F59E0B';
    if (status === 4) return '#EF4444';
    return '#64748B';
  }

  function getStatusText(status) {
    if (status === 3) return 'Completed';
    if (status === 2) return 'Pending';
    if (status === 4) return 'Cancelled';
    return 'Unknown';
  }

  function formatDate(dateString) {
    if (!dateString) return '';
    const d = new Date(dateString);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}/${mm}/${dd}`;
  }

  const copyLink = async () => {
    try {
      await Clipboard.setString(banner.link || '');
      Alert.alert('Copied!', 'Banner link copied to clipboard');
    } catch (error) {
      Alert.alert('Error', 'Failed to copy link to clipboard');
    }
  };

  const shareBanner = () => {
    Alert.alert('Share Banner', 'Opening share options...');
  };

  const downloadImages = async () => {
    if (imageUrls.length === 0) {
      Alert.alert('No Images', 'No images available to download');
      return;
    }

    try {
      // Request permission
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Permission to access media library is required');
        return;
      }

      let downloadedCount = 0;
      const totalImages = imageUrls.length;

      for (let i = 0; i < imageUrls.length; i++) {
        const imageUrl = imageUrls[i];
        try {
          // Download the image
          const fileUri = FileSystem.documentDirectory + `banner_${banner.banner_id}_${i}.jpg`;
          const downloadResult = await FileSystem.downloadAsync(imageUrl, fileUri);
          
          if (downloadResult.status === 200) {
            // Save to media library
            const asset = await MediaLibrary.createAssetAsync(downloadResult.uri);
            await MediaLibrary.createAlbumAsync('Banners', asset, false);
            downloadedCount++;
          }
        } catch (error) {
          console.log(`Failed to download image ${i}:`, error);
        }
      }

      if (downloadedCount > 0) {
        Alert.alert('Success', `${downloadedCount} out of ${totalImages} images downloaded to gallery`);
      } else {
        Alert.alert('Error', 'Failed to download any images');
      }
    } catch (error) {
      console.log('Download error:', error);
      Alert.alert('Error', 'Failed to download images');
    }
  };

  return (
    <Screen style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <ArrowLeft size={24} color="#0F172A" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Banner Details</Text>
          <TouchableOpacity style={styles.shareButton} onPress={shareBanner}>
            <Share2 size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Swiper for Images */}
        {imageUrls.length > 0 ? (
            <SwiperFlatList
            data={imageUrls}
              renderItem={({ item }) => (
              <View style={styles.imageContainer}>
                <Image 
                  source={{ uri: item }} 
                  style={styles.mainImage} 
                  resizeMode="contain"
                  onError={(error) => console.log('Image load error:', error)}
                  onLoad={() => console.log('Image loaded successfully:', item)}
                />
              </View>
              )}
              keyExtractor={(item, index) => index.toString()}
              showPagination
            paginationStyle={styles.paginationStyle}
            paginationStyleItem={styles.paginationStyleItem}
            autoplay
            autoplayDelay={3}
            autoplayLoop
          />
        ) : (
          <View style={[styles.imageContainer, styles.placeholderImage]}>
            <ImageIcon size={48} color="#CBD5E1" />
            <Text style={styles.placeholderText}>No Images</Text>
          </View>
        )}

        {/* Banner Details */}
        <View style={styles.detailsSection}>
          <Text style={styles.bannerTitle}>{banner.title}</Text>
          
          {/* Expiry Info */}
          {expirySentence ? (
            <View style={{
              backgroundColor: '#FFF7ED',
              borderRadius: 12,
              padding: 12,
              marginBottom: 16,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: '#FDBA74'
            }}>
              <Text style={{
                color: '#FF6B35',
                fontWeight: '700',
                fontSize: 15,
                fontFamily: 'Inter-Bold'
              }}>
                {expirySentence}
              </Text>
            </View>
          ) : null}
          
          <Text style={styles.bannerDescription}>{banner.description}</Text>
          
          {/* Campaign Info */}
          {campaign && (
            <View style={styles.campaignInfo}>
              <Text style={styles.campaignLabel}>Campaign:</Text>
              <Text style={styles.campaignName}>{campaign.name}</Text>
            </View>
          )}

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity style={styles.actionButton} onPress={copyLink}>
              <Link size={16} color="#3B82F6" />
              <Text style={styles.actionButtonText}>Copy Link</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionButton} onPress={downloadImages}>
              <Download size={16} color="#3B82F6" />
              <Text style={styles.actionButtonText}>Download Images</Text>
            </TouchableOpacity>
          </View>

          {/* Orders Section */}
          <View style={styles.ordersSection}>
            <Text style={styles.sectionTitle}>Orders</Text>
            {bannerTransactions.length === 0 ? (
              <Text style={styles.emptyText}>No orders yet.</Text>
            ) : (
              bannerTransactions.map((tx, i) => {
                const Icon = getTransactionIcon(tx.type);
                const description = `Commission from ${tx.customer_firstname || ''} ${tx.customer_lastname || ''}`;
                const amount = String(tx.status) === '4' ? `-${tx.amount || 0}` : `+${tx.amount || 0}`;
                const statusText = getStatusText(tx.status);
                
                return (
                  <TouchableOpacity 
                    key={tx.transaction_id || i} 
                    style={styles.transactionItem}
                    onPress={() => {
                      navigation.navigate('TransactionDetails', {
                        transaction: tx,
                        campaignName: campaign ? campaign.name : ''
                      });
                    }}
                  >
                    <View style={[styles.transactionIcon, { backgroundColor: `${getTransactionColor(tx.type)}15` }]}> 
                      <Icon size={20} color={getTransactionColor(tx.type)} />
                    </View>
                    <View style={styles.transactionInfo}>
                      <View style={styles.transactionHeader}>
                        <Text style={styles.transactionDescription}>{description}</Text>
                        <Text style={[styles.transactionAmount, { color: String(tx.status) === '4' ? '#EF4444' : '#10B981' }]}>{amount}</Text>
                      </View>
                      <View style={styles.transactionFooter}>
                        <Text style={styles.transactionDate}>{formatDate(tx.created_at)}</Text>
                        <Text style={[styles.transactionOrderId, { flex: 1 }]} numberOfLines={1} ellipsizeMode="tail">{tx.product_name || ''}</Text>
                        <View style={[styles.statusBadge, { backgroundColor: `${getStatusColor(tx.status)}15`, marginLeft: 8, alignSelf: 'center' }]}> 
                          <Text style={[styles.statusText, { color: getStatusColor(tx.status) }]}>{statusText}</Text>
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#F8FAFC' 
  },
  scrollView: { 
    flex: 1 
  },
  scrollContent: {
    paddingTop: 16,
  },
  header: {
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between',
    paddingHorizontal: 20, 
    paddingVertical: 16
  },
  backButton: {
    width: 40, 
    height: 40, 
    borderRadius: 20, 
    backgroundColor: '#FFFFFF',
    justifyContent: 'center', 
    alignItems: 'center',
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, 
    shadowRadius: 8, 
    elevation: 2
  },
  headerTitle: {
    fontSize: 18, 
    fontWeight: '700', 
    color: '#0F172A', 
    fontFamily: 'Inter-Bold'
  },
  shareButton: {
    backgroundColor: '#3B82F6', 
    borderRadius: 20, 
    width: 40, 
    height: 40,
    justifyContent: 'center', 
    alignItems: 'center'
  },
  imageContainer: {
    width,
    height: width * 0.6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderImage: {
    backgroundColor: '#F1F5F9',
  },
  placeholderText: {
    fontSize: 12,
    color: '#94A3B8',
    fontFamily: 'Inter-Regular',
    marginTop: 4,
  },
  mainImage: {
    width: '100%',
    height: '100%',
  },
  detailsSection: {
    padding: 20,
  },
  bannerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
    fontFamily: 'Inter-Bold',
  },
  bannerDescription: {
    fontSize: 16,
    color: '#64748B',
    lineHeight: 24,
    marginBottom: 16,
    fontFamily: 'Inter-Regular',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    fontSize: 14,
    color: '#64748B',
    fontFamily: 'Inter-Medium',
  },
  campaignInfo: {
    marginBottom: 24,
  },
  campaignLabel: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 4,
    fontFamily: 'Inter-Medium',
  },
  campaignName: {
    fontSize: 16,
    color: '#0F172A',
    fontFamily: 'Inter-SemiBold',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 16,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
  },
  actionButtonText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#3B82F6',
    fontFamily: 'Inter-Medium',
  },
  ordersSection: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
    fontFamily: 'Inter-Bold',
    marginBottom: 16,
  },
  emptyText: {
    color: '#64748B',
    fontStyle: 'italic',
    marginTop: 8,
    fontFamily: 'Inter-Regular',
  },
  transactionItem: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  transactionDescription: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
    fontFamily: 'Inter-SemiBold',
    flex: 1,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'Inter-Bold',
  },
  transactionFooter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  transactionDate: {
    fontSize: 12,
    color: '#64748B',
    fontFamily: 'Inter-Regular',
    marginRight: 8,
  },
  transactionOrderId: {
    fontSize: 12,
    color: '#64748B',
    fontFamily: 'Inter-Regular',
    marginRight: 8,
  },
  statusBadge: {
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  statusText: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    textTransform: 'capitalize',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  paginationStyle: {
    position: 'absolute',
    bottom: 10,
    alignSelf: 'center',
  },
  paginationStyleItem: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
});

export default BannerDetails;
