import { Alert } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { generateHTML } from './htmlGenerator.js';

const MIME_BY_EXT = {
  mp3: 'audio/mpeg',
  mpeg: 'audio/mpeg',
  wav: 'audio/wav',
  wave: 'audio/wav',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  ogg: 'audio/ogg',
  webm: 'audio/webm',
};

const getAudioMimeType = (fileName = '') => {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  return MIME_BY_EXT[ext] || 'audio/mpeg';
};

const slugify = (value = 'test') =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'test';

const readAudioDataUri = async (audioUri, audioName) => {
  if (!audioUri) return null;

  try {
    const info = await FileSystem.getInfoAsync(audioUri);
    if (!info.exists) return null;

    const base64 = await FileSystem.readAsStringAsync(audioUri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    const mime = getAudioMimeType(audioName || audioUri);
    return `data:${mime};base64,${base64}`;
  } catch (error) {
    console.warn('Could not embed audio in export:', error);
    return null;
  }
};

/**
 * Export test as a self-contained HTML file (audio embedded when possible).
 */
export const exportTestAsHtml = async (test) => {
  if (!FileSystem.documentDirectory) {
    Alert.alert('Error', 'File storage is not available on this device');
    return false;
  }

  const audioDataUri = await readAudioDataUri(test.audioUri, test.audioName);
  const htmlContent = generateHTML(test, { audioDataUri });
  const fileName = `${slugify(test.title)}-test.html`;
  const fileUri = `${FileSystem.documentDirectory}${fileName}`;

  try {
    await FileSystem.writeAsStringAsync(fileUri, htmlContent, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, {
        mimeType: 'text/html',
        dialogTitle: 'Share ListenCraft Test',
      });
    } else {
      Alert.alert('Success', `Test saved: ${fileName}`);
    }
    return true;
  } catch (error) {
    console.error('Export failed:', error);
    Alert.alert('Error', 'An error occurred while exporting the test');
    return false;
  }
};
