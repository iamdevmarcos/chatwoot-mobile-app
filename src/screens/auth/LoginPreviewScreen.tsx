import React from 'react';
import { Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components-next';
import { tailwind } from '@/theme';

const LoginPreviewScreen = () => {
  const navigation = useNavigation();

  return (
    <SafeAreaView style={tailwind.style('flex-1 bg-white px-6')}>
      <View style={tailwind.style('flex-1 items-center justify-center gap-3')}>
        <Text style={tailwind.style('text-2xl font-inter-semibold-20 text-gray-950 text-center')}>
          Login mock
        </Text>
        <Text style={tailwind.style('text-base font-inter-normal-20 text-[#5C5C5C] text-center')}>
          teste@gmail.com entrou com sucesso. Esta tela existe só para pré-visualização em
          desenvolvimento.
        </Text>
      </View>
      <Button
        text="Voltar ao login"
        variant="secondary"
        handlePress={() => navigation.goBack()}
      />
    </SafeAreaView>
  );
};

export default LoginPreviewScreen;