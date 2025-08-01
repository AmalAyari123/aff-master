import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowLeft,
  DollarSign,
  Package,
  ArrowUpCircle,
  ArrowDownCircle,
  Calendar,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../hooks/useLanguage';
import { useNavigation } from '@react-navigation/native';
import TransactionsContext from '../context/TransactionsContext';
import CampaignsContext from '../context/CampaignsContext';
import AppHeader from '../components/AppHeader';
import Screen from '../components/Screen';

const Transactions = () => {
  const navigation = useNavigation();
  const { t } = useTranslation();
  const { isRTL } = useLanguage();
  
  // Get data from contexts
  const { transactions, loading: loadingTransactions, error: transactionsError, loadTransactions } = useContext(TransactionsContext);
  const { campaigns, loading: loadingCampaigns } = useContext(CampaignsContext);

  const loading = loadingTransactions || loadingCampaigns;

  const handleRefresh = async () => {
    await loadTransactions();
  };

  // Function to get campaign name by campaign_id
  const getCampaignName = (campaignId) => {
    if (!campaigns || !Array.isArray(campaigns)) return '';
    
    const campaign = campaigns.find(c => c.campaign_id === parseInt(campaignId));
    return campaign ? campaign.name : '';
  };

  // Function to get status text and color
  const getStatusInfo = (status) => {
    switch (status) {
      case 1:
        return { text: 'Pending', color: '#F59E0B' };
      case 3:
        return { text: 'Completed', color: '#10B981' };
      default:
        return { text: 'Unknown', color: '#64748B' };
    }
  };

  // Function to format transaction description
  const getTransactionDescription = (transaction) => {
    const isCommission = transaction.type === 1;
    const isWithdrawal = transaction.type === 2;
    
    if (isCommission) {
      return `Commission earned from ${transaction.customer_firstname || ''} ${transaction.customer_lastname || ''}'s order`;
    }
    if (isWithdrawal) {
      return 'Withdrawal';
    }
    return 'Transaction';
  };

  // Function to format amount
  const getTransactionAmount = (transaction) => {
    const isCommission = transaction.type === 1;
    const isWithdrawal = transaction.type === 2;
    
    if (isCommission) return `+${transaction.amount}`;
    if (isWithdrawal) return `-${transaction.amount}`;
    return `${transaction.amount}`;
  };

  // Function to get transaction icon
  const getTransactionIcon = (transaction) => {
    const isCommission = transaction.type === 1;
    const isWithdrawal = transaction.type === 2;
    
    if (isCommission) return ArrowUpCircle;
    if (isWithdrawal) return ArrowDownCircle;
    return DollarSign;
  };

  // Function to get transaction icon color
  const getTransactionIconColor = (transaction) => {
    const isCommission = transaction.type === 1;
    const isWithdrawal = transaction.type === 2;
    
    if (isCommission) return '#10B981';
    if (isWithdrawal) return '#3B82F6';
    return '#64748B';
  };

  if (loading) {
    return (
      <Screen style={styles.container}>
        <AppHeader title="Transactions" variant="gradient" showLogo={true} showActions={true} />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#FF6B35" />
          <Text style={{ marginTop: 16, color: '#64748B' }}>Loading transactions...</Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen style={[styles.container, isRTL && styles.rtlContainer]}>
      <AppHeader
        title="Transactions"
        variant="gradient"
        showLogo={true}
        showActions={true}
      />
      
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={handleRefresh} />}
      >
        {Array.isArray(transactions) && transactions.length > 0 ? (
          transactions.map((transaction, index) => {
            const Icon = getTransactionIcon(transaction);
            const iconColor = getTransactionIconColor(transaction);
            const statusInfo = getStatusInfo(transaction.status);
            const campaignName = getCampaignName(transaction.campaign_id);
            
            return (
              <TouchableOpacity
                key={transaction.transaction_id || index}
                style={[styles.transactionItem, isRTL && styles.rtlTransactionItem]}
                onPress={() => navigation.navigate('TransactionDetails', { 
                  transaction, 
                  campaignName 
                })}
              >
                <View style={[styles.transactionIcon, { backgroundColor: `${iconColor}15` }]}>
                  <Icon size={20} color={iconColor} />
    </View>
                
                <View style={[styles.transactionInfo, isRTL && styles.rtlTransactionInfo]}>
                  <View style={[styles.transactionHeader, isRTL && styles.rtlTransactionHeader]}>
                    <Text style={[styles.transactionDescription, isRTL && styles.rtlText]}>
                      {getTransactionDescription(transaction)}
                    </Text>
                    <Text style={[
                      styles.transactionAmount,
                      { color: iconColor },
                      isRTL && styles.rtlText
                    ]}>
                      {getTransactionAmount(transaction)}
                      <Text style={styles.currency}> DT</Text>
                    </Text>
                  </View>
                  
                  <View style={[styles.transactionFooter, isRTL && styles.rtlTransactionFooter]}>
                    <Text style={[styles.transactionCampaign, isRTL && styles.rtlText]}>
                      {campaignName || 'No Campaign'}
                    </Text>
                    <Text
                      style={[styles.transactionProduct, isRTL && styles.rtlText]}
                      numberOfLines={1}
                      ellipsizeMode="tail"
                    >
                      {transaction.product_name || ''}
                    </Text>
                    <View style={[
                      styles.statusBadge, 
                      { backgroundColor: `${statusInfo.color}15` }
                    ]}>
                      <Text style={[
                        styles.statusText,
                        { color: statusInfo.color },
                        isRTL && styles.rtlText
                      ]}>
                        {statusInfo.text}
                      </Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        ) : (
          <View style={styles.emptyState}>
            <Package size={64} color="#64748B" />
            <Text style={[styles.emptyText, isRTL && styles.rtlText]}>
              No transactions found
            </Text>
            <Text style={[styles.emptySubtext, isRTL && styles.rtlText]}>
              Your transaction history will appear here
            </Text>
          </View>
        )}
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
    paddingHorizontal: 20,
    paddingVertical: 20,
    paddingBottom: 100,
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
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
  rtlTransactionItem: {
    flexDirection: 'row-reverse',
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
  rtlTransactionInfo: {
    alignItems: 'flex-end',
  },
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  rtlTransactionHeader: {
    flexDirection: 'row-reverse',
  },
  transactionDescription: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    color: '#0F172A',
    flex: 1,
  },
  transactionAmount: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  currency: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
  transactionFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  rtlTransactionFooter: {
    flexDirection: 'row-reverse',
  },
  transactionCampaign: {
    fontSize: 12,
    color: '#64748B',
    fontFamily: 'Inter-Regular',
    flex: 1,
  },
  transactionProduct: {
    fontSize: 12,
    color: '#64748B',
    fontFamily: 'Inter-Regular',
    flex: 1,
    marginHorizontal: 8,
  },
  statusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 18,
    color: '#64748B',
    fontFamily: 'Inter-Medium',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#94A3B8',
    fontFamily: 'Inter-Regular',
    marginTop: 8,
  },
  // RTL styles
  rtlContainer: {
    writingDirection: 'rtl',
  },
  rtlText: {
    textAlign: 'right',
    writingDirection: 'rtl',
  },
});

export default Transactions;