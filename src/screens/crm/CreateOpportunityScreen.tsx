import { useTailwind } from '@/theme/useTailwind';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components-next';
import i18n from '@/i18n';
import type { CrmStackParamList } from '@/navigation/stack/CrmStack';
import { PageHeader } from '@/navigation/split/PageHeader';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { showToast } from '@/utils/toastUtils';
import { useTabBarHeight } from '@/utils';

import { CrmField } from './components/crmUi';
import { createOpportunityIssue } from './crmModel';
import { createBoardOpportunity } from './crmService';

type Props = NativeStackScreenProps<CrmStackParamList, 'CreateOpportunity'>;

const CreateOpportunityScreen = ({ navigation, route }: Props) => {
  const { columnId, columnName } = route.params;
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [title, setTitle] = useState('');
  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const input = { name, phone, email, title, value };
    const issue = createOpportunityIssue(input);
    if (issue === 'name') {
      showToast({ message: i18n.t('CRM.NAME_REQUIRED') });
      return;
    }
    if (issue === 'phone') {
      showToast({ message: i18n.t('CRM.PHONE_INVALID') });
      return;
    }
    if (issue === 'email') {
      showToast({ message: i18n.t('CRM.EMAIL_INVALID') });
      return;
    }
    if (issue === 'value') {
      showToast({ message: i18n.t('CRM.VALUE_INVALID') });
      return;
    }
    setSaving(true);
    try {
      const created = await createBoardOpportunity(columnId, input);
      showToast({ message: i18n.t('CRM.CREATED') });
      navigation.replace('Opportunity', { opportunityId: created.id });
    } catch (error) {
      showToast({ message: error instanceof Error ? error.message : i18n.t('CRM.CREATE_ERROR') });
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[tailwind.style('flex-1'), { backgroundColor: palette.canvas }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top, paddingBottom: tabBarHeight + 24 }}>
        <PageHeader title={i18n.t('CRM.CREATE')} onBack={() => navigation.goBack()} />
        <View style={tailwind.style('px-4')}>
          <Text
            style={[tailwind.style('text-sm font-inter-medium-24 mb-4'), { color: palette.muted }]}>
            {columnName}
          </Text>
          <CrmField
            testID="crm-name"
            label={i18n.t('CRM.NAME')}
            value={name}
            onChangeText={setName}
          />
          <CrmField
            testID="crm-phone"
            label={i18n.t('CRM.PHONE')}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
          <CrmField
            testID="crm-email"
            label={i18n.t('CRM.EMAIL')}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
          />
          <CrmField
            testID="crm-title"
            label={i18n.t('CRM.TITLE_FIELD')}
            value={title}
            onChangeText={setTitle}
          />
          <CrmField
            testID="crm-value"
            label={i18n.t('CRM.VALUE')}
            value={value}
            onChangeText={setValue}
            keyboardType="decimal-pad"
          />
          <Button
            testID="crm-submit"
            text={i18n.t('CRM.CREATE')}
            isLoading={saving}
            handlePress={() => void save()}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default CreateOpportunityScreen;
