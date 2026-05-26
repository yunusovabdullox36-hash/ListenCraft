import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Switch,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { 
  Save, 
  Share2, 
  PlusCircle, 
  FileText,
  Music, 
  Clock,
  Trash2, 
  Play, 
  Pause,
  ChevronUp,
  ChevronDown,
  Layout,
  Eye,
  Settings as SettingsIcon,
  X
} from 'lucide-react-native';
import { getTestById, saveTest } from '../../src/utils/storage';
import { exportTestAsHtml } from '../../src/utils/exportTest';
import { useTestAudioPlayer } from '../../src/hooks/useTestAudioPlayer';
import { useResponsive, CONTENT_MAX_WIDTH } from '../../src/utils/responsive';
import { LinearGradient } from 'expo-linear-gradient';

const initialTestState = {
  id: Date.now(),
  title: '',
  instructions: '',
  audioUri: null,
  audioName: null,
  settings: {
    timer: false,
    timeLimit: 30,
  },
  questions: []
};

const getQuestionDefaults = (type) => {
  if (type === 'MCQ') return { options: ['', '', '', ''], correctIndex: 0 };
  if (type === 'T/F') return { correctValue: true };
  if (type === 'Fill') return { correctAnswer: '' };
  if (type === 'Short') return { correctAnswer: '' };
  if (type === 'Match') return { pairs: [{ left: '', right: '' }, { left: '', right: '' }] };
  if (type === 'Order') return { items: ['', '', ''] };
  return {};
};

const getTotalPoints = (questions = []) =>
  questions.reduce((sum, question) => sum + (parseInt(question.points, 10) || 0), 0);

const shuffleWithSeed = (items = [], seed = 1) => {
  const arr = [...items];
  let state = Math.abs(Number(seed)) || 1;
  for (let i = arr.length - 1; i > 0; i -= 1) {
    state = (state * 9301 + 49297) % 233280;
    const j = state % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

export default function TestBuilderScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { horizontalPadding, isCompact, width } = useResponsive();
  const [activeTab, setActiveTab] = useState('editor');
  const [test, setTest] = useState(initialTestState);
  const [showTypePicker, setShowTypePicker] = useState(false);
  const [isLoading, setIsLoading] = useState(id !== 'new');
  const { isPlaying, togglePlay, stop } = useTestAudioPlayer(test.audioUri);
  const contentWidth = Math.min(width, CONTENT_MAX_WIDTH);

  const validateTest = (mode = 'save') => {
    if (!test.title.trim()) {
      Alert.alert('Error', 'Please enter a test title');
      return false;
    }

    if (mode === 'export' && test.questions.length === 0) {
      Alert.alert('Error', 'Add at least one question before exporting');
      return false;
    }

    if (mode !== 'export') return true;

    for (let index = 0; index < test.questions.length; index += 1) {
      const question = test.questions[index];
      const number = index + 1;

      if (!question.text?.trim()) {
        Alert.alert('Error', `Question ${number} text is empty`);
        return false;
      }

      if ((parseInt(question.points, 10) || 0) <= 0) {
        Alert.alert('Error', `Question ${number} points must be 1 or greater`);
        return false;
      }

      if (question.type === 'MCQ' && question.options.some((option) => !option.trim())) {
        Alert.alert('Error', `Please fill all options for Question ${number}`);
        return false;
      }

      if ((question.type === 'Fill' || question.type === 'Short') && !question.correctAnswer?.trim()) {
        Alert.alert('Error', `Enter a correct answer for Question ${number}`);
        return false;
      }

      if (question.type === 'Match' && question.pairs.some((pair) => !pair.left.trim() || !pair.right.trim())) {
        Alert.alert('Error', `Please fill all pairs for Question ${number}`);
        return false;
      }

      if (question.type === 'Order' && question.items.some((item) => !item.trim())) {
        Alert.alert('Error', `Please fill all items for Question ${number}`);
        return false;
      }
    }

    return true;
  };

  useEffect(() => {
    if (id !== 'new') {
      loadInitialData();
    } else {
      setTest({ ...initialTestState, id: Date.now() });
      setIsLoading(false);
    }
  }, [id]);

  const loadInitialData = async () => {
    const found = await getTestById(id);
    if (found) {
      setTest(found);
    } else {
      Alert.alert('Error', 'Test not found');
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/');
      }
    }
    setIsLoading(false);
  };

  const handleSave = async (silent = false, mode = 'save') => {
    if (!validateTest(mode)) {
      return false;
    }

    const ok = await saveTest(test);
    if (!ok) {
      Alert.alert('Error', 'Could not save test');
      return false;
    }
    if (!silent) {
      Alert.alert('Success', 'Test saved successfully');
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/');
      }
    }
    return true;
  };

  const handleExport = async () => {
    const saved = await handleSave(true, 'export');
    if (!saved) return;
    await exportTestAsHtml(test);
  };

  const pickAudio = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'audio/*',
        copyToCacheDirectory: true,
      });

      if (!result.canceled) {
        stop();

        setTest({ 
          ...test, 
          audioUri: result.assets[0].uri, 
          audioName: result.assets[0].name 
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const removeAudio = () => {
    stop();
    setTest({ ...test, audioUri: null, audioName: null });
  };

  const playSound = async () => {
    try {
      await togglePlay();
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Could not play audio file');
    }
  };

  const addQuestion = (type) => {
    const newQuestion = {
      id: Date.now(),
      type,
      text: '',
      points: '5',
      expanded: true,
      ...getQuestionDefaults(type),
    };

    setTest({
      ...test,
      questions: [...test.questions.map(q => ({ ...q, expanded: false })), newQuestion]
    });
    setShowTypePicker(false);
  };

  const updateQuestion = (id, updates) => {
    setTest({
      ...test,
      questions: test.questions.map(q => q.id === id ? { ...q, ...updates } : q)
    });
  };

  const deleteQuestion = (id) => {
    setTest({
      ...test,
      questions: test.questions.filter(q => q.id !== id)
    });
  };

  const moveQuestion = (index, direction) => {
    const newQuestions = [...test.questions];
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex >= 0 && newIndex < newQuestions.length) {
      [newQuestions[index], newQuestions[newIndex]] = [newQuestions[newIndex], newQuestions[index]];
      setTest({ ...test, questions: newQuestions });
    }
  };

  const toggleExpand = (id) => {
    setTest({
      ...test,
      questions: test.questions.map(q => q.id === id ? { ...q, expanded: !q.expanded } : { ...q, expanded: false })
    });
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={{ color: '#e2ecff' }}>Loading...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={100}
    >
      <Stack.Screen 
        options={{
          headerTitle: id === 'new' ? 'New Test' : 'Edit Test',
          headerRight: () => (
            <TouchableOpacity onPress={handleExport} style={{ marginRight: 15 }}>
              <Share2 size={22} color="#3d7fff" />
            </TouchableOpacity>
          )
        }}
      />

      <View style={[styles.tabBar, { marginHorizontal: horizontalPadding, maxWidth: contentWidth, alignSelf: 'center', width: '100%' }]}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'editor' && styles.activeTab]}
          onPress={() => setActiveTab('editor')}
        >
          <Layout size={18} color={activeTab === 'editor' ? 'white' : '#7a9cc8'} />
          <Text style={[styles.tabText, activeTab === 'editor' && styles.activeTabText]}>Editor</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'preview' && styles.activeTab]}
          onPress={() => setActiveTab('preview')}
        >
          <Eye size={18} color={activeTab === 'preview' ? 'white' : '#7a9cc8'} />
          <Text style={[styles.tabText, activeTab === 'preview' && styles.activeTabText]}>Preview</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: horizontalPadding,
            maxWidth: contentWidth,
            alignSelf: 'center',
            width: '100%',
          },
        ]}
      >
        {activeTab === 'editor' ? (
          <>
            {/* Test Settings */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <SettingsIcon size={16} color="#3d7fff" />
                <Text style={styles.sectionTitle}>General Settings</Text>
              </View>
              <View style={styles.card}>
                <TextInput
                  style={styles.input}
                  placeholder="Test Title (e.g., IELTS Listening Practice)"
                  placeholderTextColor="#7a9cc8"
                  value={test.title}
                  onChangeText={(title) => setTest({ ...test, title })}
                />
                <TextInput
                  style={[styles.input, { height: 80 }]}
                  placeholder="Instructions for students..."
                  placeholderTextColor="#7a9cc8"
                  multiline
                  value={test.instructions}
                  onChangeText={(instructions) => setTest({ ...test, instructions })}
                />
                <View style={styles.settingRow}>
                  <View>
                    <Text style={styles.settingLabel}>Time Limit</Text>
                    <Text style={styles.settingSublabel}>Auto-submit when finished</Text>
                  </View>
                  <Switch
                    value={test.settings.timer}
                    onValueChange={(timer) => setTest({ ...test, settings: { ...test.settings, timer } })}
                    trackColor={{ false: '#1e3260', true: '#3d7fff' }}
                  />
                </View>
                {test.settings.timer && (
                  <View style={styles.settingRow}>
                    <Text style={styles.settingLabel}>Duration (minutes)</Text>
                    <TextInput
                      style={[styles.input, { width: 60, marginBottom: 0, textAlign: 'center' }]}
                      keyboardType="numeric"
                      value={test.settings.timeLimit.toString()}
                      onChangeText={(val) => setTest({ ...test, settings: { ...test.settings, timeLimit: parseInt(val) || 0 } })}
                    />
                  </View>
                )}
              </View>
            </View>

            {/* Audio Upload */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Music size={16} color="#3d7fff" />
                <Text style={styles.sectionTitle}>Audio Material</Text>
              </View>
              <TouchableOpacity
                style={[styles.uploadBox, test.audioUri && styles.uploadBoxActive]}
                onPress={pickAudio}
              >
                {test.audioUri ? (
                  <View style={styles.audioInfo}>
                    <Music size={32} color="#3d7fff" />
                    <Text style={styles.audioName} numberOfLines={1}>{test.audioName}</Text>
                    <View style={styles.audioControls}>
                      <TouchableOpacity onPress={playSound} style={styles.playBtn}>
                        {isPlaying ? <Pause size={24} color="white" /> : <Play size={24} color="white" />}
                      </TouchableOpacity>
                      <TouchableOpacity onPress={removeAudio} style={styles.removeBtn}>
                        <Trash2 size={20} color="#ff4757" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <>
                    <View style={styles.uploadIconContainer}>
                      <PlusCircle size={32} color="#3d7fff" />
                    </View>
                    <Text style={styles.uploadText}>Upload Audio File</Text>
                    <Text style={styles.uploadSubtext}>MP3, WAV, or M4A supported</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {/* Questions List */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Layout size={16} color="#3d7fff" />
                <Text style={styles.sectionTitle}>Questions</Text>
                <Text style={styles.statsText}>
                  {test.questions.length} total | {getTotalPoints(test.questions)} points
                </Text>
              </View>

              {test.questions.map((q, index) => (
                <QuestionItem
                  key={q.id}
                  question={q}
                  index={index}
                  onUpdate={(updates) => updateQuestion(q.id, updates)}
                  onDelete={() => deleteQuestion(q.id)}
                  onMoveUp={() => moveQuestion(index, 'up')}
                  onMoveDown={() => moveQuestion(index, 'down')}
                  onToggleExpand={() => toggleExpand(q.id)}
                  isFirst={index === 0}
                  isLast={index === test.questions.length - 1}
                />
              ))}

              <TouchableOpacity
                style={styles.addBtn}
                onPress={() => setShowTypePicker(true)}
              >
                <PlusCircle size={24} color="#3d7fff" />
                <Text style={styles.addBtnText}>Add New Question</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          /* PREVIEW TAB - Student View (Answers hidden) */
          <View style={styles.previewContainer}>
            <View style={styles.previewCard}>
              <Text style={styles.previewTitle}>{test.title || 'Untitled Test'}</Text>
              
              <View style={styles.previewStats}>
                <View style={styles.previewBadge}>
                  <FileText size={14} color="#3d7fff" />
                  <Text style={styles.previewBadgeText}>{test.questions.length} questions</Text>
                </View>
                <View style={[styles.previewBadge, { backgroundColor: 'rgba(0,214,143,0.1)' }]}>
                  <Text style={[styles.previewBadgeText, { color: '#00d68f' }]}>
                    {getTotalPoints(test.questions)} pts
                  </Text>
                </View>
                {test.settings.timer && (
                  <View style={[styles.previewBadge, { backgroundColor: 'rgba(255,71,87,0.1)' }]}>
                    <Clock size={14} color="#ff4757" />
                    <Text style={[styles.previewBadgeText, { color: '#ff4757' }]}>{test.settings.timeLimit}m</Text>
                  </View>
                )}
              </View>

              {test.instructions ? (
                <View style={styles.previewSection}>
                  <Text style={styles.previewSectionTitle}>INSTRUCTIONS</Text>
                  <Text style={styles.previewText}>{test.instructions}</Text>
                </View>
              ) : null}

              {test.audioName && (
                <View style={styles.previewSection}>
                  <Text style={styles.previewSectionTitle}>AUDIO MATERIAL</Text>
                  <View style={styles.previewAudioPlayer}>
                    <TouchableOpacity onPress={playSound} style={styles.previewPlayBtn}>
                      {isPlaying ? <Pause size={20} color="white" /> : <Play size={20} color="white" />}
                    </TouchableOpacity>
                    <Text style={styles.previewAudioName} numberOfLines={1}>{test.audioName}</Text>
                  </View>
                </View>
              )}

              <View style={styles.previewQuestionsList}>
                {test.questions.map((q, i) => (
                  <View key={q.id} style={styles.previewQItem}>
                    <View style={styles.previewQHeader}>
                      <Text style={styles.previewQNumber}>QUESTION {i + 1}</Text>
                      <Text style={styles.previewQPts}>{q.points} PTS</Text>
                    </View>
                    <Text style={styles.previewQText}>{q.text || 'Question text not provided'}</Text>
                    
                    {q.type === 'MCQ' && (
                      <View style={styles.previewOptions}>
                        {q.options.map((opt, j) => (
                          <View key={j} style={styles.previewOption}>
                            <View style={styles.previewLetter}><Text style={styles.previewLetterText}>{String.fromCharCode(65 + j)}</Text></View>
                            <Text style={styles.previewOptionText}>{opt || '...'}</Text>
                          </View>
                        ))}
                      </View>
                    )}

                    {q.type === 'T/F' && (
                      <View style={styles.previewTFRow}>
                        <View style={styles.previewTFBtn}>
                          <Text style={styles.previewTFText}>TRUE</Text>
                        </View>
                        <View style={styles.previewTFBtn}>
                          <Text style={styles.previewTFText}>FALSE</Text>
                        </View>
                      </View>
                    )}

                    {q.type === 'Fill' && (
                      <View style={styles.previewInputBox}>
                        <Text style={styles.previewInputPlaceholder}>Type your answer here...</Text>
                      </View>
                    )}

                    {q.type === 'Short' && (
                      <View style={styles.previewInputBox}>
                        <Text style={styles.previewInputPlaceholder}>Enter short response...</Text>
                      </View>
                    )}

                    {q.type === 'Match' && (
                      <View style={styles.previewOptions}>
                        {q.pairs.map((pair, j) => (
                          <View key={j} style={styles.previewOption}>
                            <Text style={styles.previewOptionText}>{pair.left || '...'}</Text>
                            <Text style={styles.previewOptionText}>→</Text>
                            <Text style={styles.previewOptionText}>Select option</Text>
                          </View>
                        ))}
                      </View>
                    )}

                    {q.type === 'Order' && (
                      <View style={styles.previewOptions}>
                        {shuffleWithSeed(q.items, q.id).map((item, j) => (
                          <View key={j} style={styles.previewOption}>
                            <View style={styles.previewLetter}>
                              <Text style={styles.previewLetterText}>#</Text>
                            </View>
                            <Text style={styles.previewOptionText}>{item || '...'}</Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                ))}
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Footer Actions */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) + (isCompact ? 4 : 8), paddingHorizontal: horizontalPadding }]}>
        <View style={{ maxWidth: contentWidth, width: '100%', alignSelf: 'center', flexDirection: 'row', gap: 16 }}>
        <TouchableOpacity style={styles.saveBtn} onPress={() => handleSave()}>
          <Save size={20} color="#3d7fff" />
          <Text style={styles.saveBtnText}>Save</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.exportBtn} onPress={handleExport}>
          <Share2 size={20} color="white" />
          <Text style={styles.exportBtnText}>Export Test</Text>
        </TouchableOpacity>
        </View>
      </View>

      {/* Type Picker Modal */}
      <Modal
        visible={showTypePicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowTypePicker(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowTypePicker(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Choose Question Type</Text>
              <TouchableOpacity onPress={() => setShowTypePicker(false)}>
                <X size={24} color="#7a9cc8" />
              </TouchableOpacity>
            </View>
            <View style={styles.grid}>
              {[
                { type: 'MCQ', label: 'Multiple Choice (MCQ)', color: '#3d7fff' },
                { type: 'T/F', label: 'True/False (T/F)', color: '#00d68f' },
                { type: 'Fill', label: 'Fill in the Blank', color: '#ffaa00' },
                { type: 'Short', label: 'Short Answer', color: '#a855f7' },
                { type: 'Match', label: 'Matching Pairs', color: '#ff6b9d' },
                { type: 'Order', label: 'Ordering / Ranking', color: '#06b2d2' },
              ].map((item) => (
                <TouchableOpacity
                  key={item.type}
                  style={[styles.gridItem, { width: isCompact ? '100%' : '48%' }]}
                  onPress={() => addQuestion(item.type)}
                >
                  <LinearGradient
                    colors={[item.color, item.color + 'aa']}
                    style={styles.gridIcon}
                  >
                    <Text style={{ color: 'white', fontWeight: 'bold' }}>{item.type}</Text>
                  </LinearGradient>
                  <Text style={styles.gridLabel}>{item.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </KeyboardAvoidingView>
  );
}

function QuestionItem({ question, index, onUpdate, onDelete, onMoveUp, onMoveDown, onToggleExpand, isFirst, isLast }) {
  const getQuestionColor = (type) => {
    switch (type) {
      case 'MCQ': return '#3d7fff';
      case 'T/F': return '#00d68f';
      case 'Fill': return '#ffaa00';
      case 'Short': return '#a855f7';
      case 'Match': return '#ff6b9d';
      case 'Order': return '#06b2d2';
      default: return '#7a9cc8';
    }
  };

  const renderEditor = () => {
    switch (question.type) {
      case 'MCQ':
        return (
          <View style={styles.qEditor}>
            <TextInput
              style={styles.qInput}
              placeholder="Question text..."
              placeholderTextColor="#7a9cc8"
              multiline
              value={question.text}
              onChangeText={(text) => onUpdate({ text })}
            />
            {question.options.map((opt, idx) => (
              <View key={idx} style={styles.optionRow}>
                <TouchableOpacity
                  style={[styles.letterCircle, question.correctIndex === idx && { backgroundColor: '#3d7fff' }]}
                  onPress={() => onUpdate({ correctIndex: idx })}
                >
                  <Text style={{ color: 'white', fontWeight: 'bold' }}>{String.fromCharCode(65 + idx)}</Text>
                </TouchableOpacity>
                <TextInput
                  style={[styles.qInput, { flex: 1, marginBottom: 0 }]}
                  placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                  placeholderTextColor="#7a9cc8"
                  value={opt}
                  onChangeText={(text) => {
                    const newOpts = [...question.options];
                    newOpts[idx] = text;
                    onUpdate({ options: newOpts });
                  }}
                />
              </View>
            ))}
            <Text style={styles.hintText}>* Tap the letter to set correct answer (visible only to you, hidden in HTML export)</Text>
          </View>
        );
      case 'T/F':
        return (
          <View style={styles.qEditor}>
             <TextInput
              style={styles.qInput}
              placeholder="Question text..."
              placeholderTextColor="#7a9cc8"
              multiline
              value={question.text}
              onChangeText={(text) => onUpdate({ text })}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
               <TouchableOpacity 
                 style={[styles.tfBtn, question.correctValue === true && { backgroundColor: '#00d68f' }]}
                 onPress={() => onUpdate({ correctValue: true })}
               >
                 <Text style={{ color: 'white', fontWeight: 'bold' }}>TRUE</Text>
               </TouchableOpacity>
               <TouchableOpacity 
                 style={[styles.tfBtn, question.correctValue === false && { backgroundColor: '#ff4757' }]}
                 onPress={() => onUpdate({ correctValue: false })}
               >
                 <Text style={{ color: 'white', fontWeight: 'bold' }}>FALSE</Text>
               </TouchableOpacity>
            </View>
            <Text style={styles.hintText}>* Correct answer for grading (hidden in HTML export)</Text>
          </View>
        );
      case 'Fill':
        return (
          <View style={styles.qEditor}>
            <TextInput
              style={styles.qInput}
              placeholder="Question text (e.g., London is the capital of ___.)"
              placeholderTextColor="#7a9cc8"
              multiline
              value={question.text}
              onChangeText={(text) => onUpdate({ text })}
            />
            <TextInput
              style={styles.qInput}
              placeholder="Correct answer (teacher only)"
              placeholderTextColor="#7a9cc8"
              value={question.correctAnswer}
              onChangeText={(correctAnswer) => onUpdate({ correctAnswer })}
            />
            <Text style={styles.hintText}>* Case-insensitive · hidden in HTML export</Text>
          </View>
        );
      case 'Short':
        return (
          <View style={styles.qEditor}>
            <TextInput
              style={styles.qInput}
              placeholder="Question text..."
              placeholderTextColor="#7a9cc8"
              multiline
              value={question.text}
              onChangeText={(text) => onUpdate({ text })}
            />
            <TextInput
              style={styles.qInput}
              placeholder="Correct answer (teacher only)"
              placeholderTextColor="#7a9cc8"
              value={question.correctAnswer}
              onChangeText={(correctAnswer) => onUpdate({ correctAnswer })}
            />
            <Text style={styles.hintText}>* Hidden in HTML export</Text>
          </View>
        );
      case 'Match':
        return (
          <View style={styles.qEditor}>
            <TextInput
              style={styles.qInput}
              placeholder="Matching instruction (e.g., Match the terms)..."
              placeholderTextColor="#7a9cc8"
              value={question.text}
              onChangeText={(text) => onUpdate({ text })}
            />
            {question.pairs.map((pair, idx) => (
              <View key={idx} style={styles.pairRow}>
                <TextInput
                  style={[styles.qInput, { flex: 1, marginBottom: 0 }]}
                  placeholder="Left"
                  placeholderTextColor="#7a9cc8"
                  value={pair.left}
                  onChangeText={(text) => {
                    const newPairs = [...question.pairs];
                    newPairs[idx].left = text;
                    onUpdate({ pairs: newPairs });
                  }}
                />
                <Text style={{ color: '#7a9cc8' }}>→</Text>
                <TextInput
                  style={[styles.qInput, { flex: 1, marginBottom: 0 }]}
                  placeholder="Right"
                  placeholderTextColor="#7a9cc8"
                  value={pair.right}
                  onChangeText={(text) => {
                    const newPairs = [...question.pairs];
                    newPairs[idx].right = text;
                    onUpdate({ pairs: newPairs });
                  }}
                />
                <TouchableOpacity onPress={() => {
                  if (question.pairs.length > 2) {
                    onUpdate({ pairs: question.pairs.filter((_, i) => i !== idx) });
                  }
                }}>
                  <Trash2 size={18} color="#ff4757" />
                </TouchableOpacity>
              </View>
            ))}
            <TouchableOpacity 
              onPress={() => onUpdate({ pairs: [...question.pairs, { left: '', right: '' }] })}
              style={{ padding: 10 }}
            >
              <Text style={{ color: '#3d7fff', fontWeight: 'bold' }}>+ Add Pair</Text>
            </TouchableOpacity>
          </View>
        );
      case 'Order':
        return (
          <View style={styles.qEditor}>
            <TextInput
              style={styles.qInput}
              placeholder="Ordering instruction..."
              placeholderTextColor="#7a9cc8"
              value={question.text}
              onChangeText={(text) => onUpdate({ text })}
            />
            {question.items.map((item, idx) => (
              <View key={idx} style={styles.optionRow}>
                <View style={styles.letterCircle}>
                  <Text style={{ color: 'white', fontWeight: 'bold' }}>{idx + 1}</Text>
                </View>
                <TextInput
                  style={[styles.qInput, { flex: 1, marginBottom: 0 }]}
                  placeholder={`Item ${idx + 1}`}
                  placeholderTextColor="#7a9cc8"
                  value={item}
                  onChangeText={(text) => {
                    const newItems = [...question.items];
                    newItems[idx] = text;
                    onUpdate({ items: newItems });
                  }}
                />
                <TouchableOpacity onPress={() => {
                  if (question.items.length > 2) {
                    onUpdate({ items: question.items.filter((_, i) => i !== idx) });
                  }
                }}>
                  <Trash2 size={18} color="#ff4757" />
                </TouchableOpacity>
              </View>
            ))}
             <TouchableOpacity 
              onPress={() => onUpdate({ items: [...question.items, ''] })}
              style={{ padding: 10 }}
            >
              <Text style={{ color: '#3d7fff', fontWeight: 'bold' }}>+ Add Item</Text>
            </TouchableOpacity>
            <Text style={styles.hintText}>* Enter items in their CORRECT order</Text>
          </View>
        );
      default:
        return null;
    }
  };

  return (
    <View style={[styles.qCard, question.expanded && { borderColor: '#3d7fff' }]}>
      <TouchableOpacity style={styles.qCardHeader} onPress={onToggleExpand}>
        <View style={[styles.qTypeBadge, { backgroundColor: getQuestionColor(question.type) }]}>
          <Text style={styles.qTypeText}>{index + 1}</Text>
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.qTitle} numberOfLines={1}>{question.text || `${question.type} Question`}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
            <Text style={[styles.qBadgeText, { color: getQuestionColor(question.type) }]}>{question.type}</Text>
            <Text style={styles.qPtsText}> | {question.points} pts</Text>
          </View>
        </View>
        <View style={styles.qActions}>
          <TouchableOpacity
            onPress={(event) => {
              event.stopPropagation();
              onMoveUp();
            }}
            disabled={isFirst}
          >
            <ChevronUp size={20} color={isFirst ? '#1e3260' : '#7a9cc8'} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={(event) => {
              event.stopPropagation();
              onMoveDown();
            }}
            disabled={isLast}
          >
            <ChevronDown size={20} color={isLast ? '#1e3260' : '#7a9cc8'} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={(event) => {
              event.stopPropagation();
              onDelete();
            }}
          >
            <Trash2 size={18} color="#ff4757" />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>

      {question.expanded && (
        <View style={styles.qExpandedContent}>
          {renderEditor()}
          <View style={styles.pointsRow}>
            <Text style={{ color: '#e2ecff', fontWeight: 'bold' }}>Points:</Text>
            <TextInput
              style={[styles.qInput, { width: 60, marginBottom: 0, marginLeft: 10, textAlign: 'center' }]}
              keyboardType="numeric"
              value={question.points}
              onChangeText={(points) => onUpdate({ points })}
            />
          </View>
          <TouchableOpacity style={styles.doneBtn} onPress={onToggleExpand}>
            <Text style={{ color: 'white', fontWeight: 'bold' }}>Done</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#070c1a',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#070c1a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#142040',
    padding: 6,
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 12,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 8,
  },
  activeTab: {
    backgroundColor: '#3d7fff',
  },
  tabText: {
    color: '#7a9cc8',
    fontWeight: 'bold',
    fontSize: 14,
  },
  activeTabText: {
    color: 'white',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 140,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#3d7fff',
  },
  statsText: {
    color: '#7a9cc8',
    fontSize: 12,
    marginLeft: 'auto',
  },
  card: {
    backgroundColor: '#142040',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(61, 127, 255, 0.2)',
  },
  input: {
    backgroundColor: '#0a1229',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(61, 127, 255, 0.1)',
    padding: 16,
    color: '#e2ecff',
    marginBottom: 16,
    textAlignVertical: 'top',
    fontSize: 16,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  settingLabel: {
    color: '#e2ecff',
    fontWeight: '700',
    fontSize: 16,
  },
  settingSublabel: {
    color: '#7a9cc8',
    fontSize: 12,
  },
  uploadBox: {
    backgroundColor: 'rgba(61, 127, 255, 0.05)',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'rgba(61, 127, 255, 0.2)',
    borderStyle: 'dashed',
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadBoxActive: {
    borderStyle: 'solid',
    borderColor: '#3d7fff',
    backgroundColor: 'rgba(61, 127, 255, 0.1)',
  },
  uploadIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(61, 127, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  uploadText: {
    color: '#e2ecff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  uploadSubtext: {
    color: '#7a9cc8',
    fontSize: 12,
    marginTop: 4,
  },
  audioInfo: {
    width: '100%',
    alignItems: 'center',
  },
  audioName: {
    color: '#e2ecff',
    fontWeight: 'bold',
    marginTop: 8,
    textAlign: 'center',
  },
  audioControls: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 16,
  },
  playBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#3d7fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#ff4757',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qCard: {
    backgroundColor: '#142040',
    borderRadius: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(61, 127, 255, 0.1)',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  qCardHeader: {
    flexDirection: 'row',
    padding: 18,
    alignItems: 'center',
  },
  qTypeBadge: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qTypeText: {
    color: 'white',
    fontWeight: 'bold',
  },
  qTitle: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 16,
    letterSpacing: -0.3,
  },
  qBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  qPtsText: {
    fontSize: 11,
    color: '#7a9cc8',
  },
  qActions: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  qExpandedContent: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#1e3260',
    backgroundColor: '#0d1630',
  },
  qEditor: {
    marginTop: 5,
  },
  qInput: {
    backgroundColor: '#0a1229',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(61, 127, 255, 0.1)',
    padding: 14,
    color: '#e2ecff',
    marginBottom: 16,
    textAlignVertical: 'top',
    fontSize: 15,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  letterCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#1e3260',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tfBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#1e3260',
    alignItems: 'center',
  },
  pairRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  pointsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#1e3260',
  },
  hintText: {
    color: '#7a9cc8',
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: -8,
    marginBottom: 16,
  },
  doneBtn: {
    backgroundColor: '#3d7fff',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 24,
    shadowColor: '#3d7fff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    borderWidth: 2,
    borderColor: 'rgba(61, 127, 255, 0.3)',
    borderStyle: 'dashed',
    borderRadius: 20,
    marginTop: 10,
    gap: 12,
    backgroundColor: 'rgba(61, 127, 255, 0.05)',
  },
  addBtnText: {
    color: '#3d7fff',
    fontWeight: '800',
    fontSize: 18,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: 16,
    backgroundColor: '#070c1a',
    borderTopWidth: 1,
    borderTopColor: 'rgba(61, 127, 255, 0.2)',
    gap: 16,
  },
  saveBtn: {
    flex: 1,
    height: 56,
    backgroundColor: 'transparent',
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderColor: '#3d7fff',
  },
  saveBtnText: {
    color: '#3d7fff',
    fontWeight: '800',
    fontSize: 16,
  },
  exportBtn: {
    flex: 2,
    height: 56,
    backgroundColor: '#3d7fff',
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: '#3d7fff',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  },
  exportBtnText: {
    color: 'white',
    fontWeight: '800',
    fontSize: 18,
    letterSpacing: 0.5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#142040',
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    padding: 30,
    paddingBottom: 50,
    borderWidth: 1,
    borderColor: 'rgba(61, 127, 255, 0.2)',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  gridItem: {
    width: '48%',
    backgroundColor: '#0a1229',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(61, 127, 255, 0.1)',
  },
  gridIcon: {
    width: 50,
    height: 50,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  gridLabel: {
    color: '#e2ecff',
    fontSize: 12,
    textAlign: 'center',
    fontWeight: '500',
  },
  previewContainer: {
    flex: 1,
  },
  previewCard: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 24,
    minHeight: 500,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
  },
  previewTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#070c1a',
    textAlign: 'center',
  },
  previewStats: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginTop: 12,
    marginBottom: 20,
  },
  previewBadge: {
    backgroundColor: 'rgba(61, 127, 255, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  previewBadgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#3d7fff',
  },
  previewSection: {
    marginBottom: 20,
  },
  previewSectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#7a9cc8',
    marginBottom: 8,
    letterSpacing: 1,
  },
  previewText: {
    fontSize: 15,
    color: '#333',
    lineHeight: 22,
    backgroundColor: '#f8faff',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#edf2f7',
  },
  previewAudioPlayer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f4ff',
    padding: 12,
    borderRadius: 16,
    gap: 12,
  },
  previewPlayBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#3d7fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewAudioName: {
    fontSize: 14,
    color: '#3d7fff',
    fontWeight: '600',
    flex: 1,
  },
  previewQuestionsList: {
    marginTop: 10,
  },
  previewQItem: {
    marginBottom: 24,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#edf2f7',
  },
  previewQHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  previewQNumber: {
    fontSize: 11,
    fontWeight: '800',
    color: '#3d7fff',
  },
  previewQPts: {
    fontSize: 11,
    fontWeight: '800',
    color: '#7a9cc8',
  },
  previewQText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#070c1a',
    marginBottom: 16,
  },
  previewOptions: {
    gap: 10,
  },
  previewOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f8faff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#edf2f7',
    gap: 12,
  },
  previewOptionCorrect: {
    backgroundColor: '#e6fffa',
    borderColor: '#00d68f',
  },
  previewLetter: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#edf2f7',
  },
  previewLetterText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#3d7fff',
  },
  previewOptionText: {
    fontSize: 15,
    color: '#333',
  },
  previewTFRow: {
    flexDirection: 'row',
    gap: 12,
  },
  previewTFBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#edf2f7',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8faff',
  },
  previewTFText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#7a9cc8',
  },
  previewInputBox: {
    padding: 14,
    backgroundColor: '#f8faff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#edf2f7',
  },
  previewInputPlaceholder: {
    fontSize: 15,
    color: '#7a9cc8',
    fontWeight: '500',
  },
  previewInstructions: {
    marginTop: 10,
    color: '#444',
    fontSize: 14,
    backgroundColor: '#f0f4ff',
    padding: 12,
    borderRadius: 10,
  },
  previewAudio: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 15,
    padding: 10,
    borderWidth: 1,
    borderColor: '#3d7fff',
    borderRadius: 10,
  },
  previewQuestion: {
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  previewQuestionText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#070c1a',
  },
  previewQuestionType: {
    fontSize: 12,
    color: '#7a9cc8',
    marginTop: 4,
  }
});
