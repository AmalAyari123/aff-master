// app/navigation/CampaignNavigator.js
import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import Campaignss from '../screens/Campaignss';
import CampaignDetails from '../screens/CampaignDetails';
import DataAffiliate from '../screens/DataAffiliate';
import TransactionDetails from '../screens/TransactionDetails';

const Stack = createStackNavigator();

const CampaignNavigator = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Campaigns" component={Campaignss} />
    <Stack.Screen name="CampaignDetails" component={CampaignDetails} />
    <Stack.Screen name="TransactionDetails" component={TransactionDetails} />
  </Stack.Navigator>
);

export default CampaignNavigator;
