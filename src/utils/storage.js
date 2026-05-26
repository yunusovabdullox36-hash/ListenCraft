import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@listencraft_tests';

export const normalizeId = (id) => String(id);

export const saveTest = async (test) => {
  try {
    const existingTests = await getTests();
    const testId = normalizeId(test.id);
    const index = existingTests.findIndex((t) => normalizeId(t.id) === testId);

    const payload = { ...test, id: test.id };

    if (index > -1) {
      existingTests[index] = payload;
    } else {
      existingTests.unshift(payload);
    }

    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(existingTests));
    return true;
  } catch (error) {
    console.error('Error saving test:', error);
    return false;
  }
};

export const getTests = async () => {
  try {
    const tests = await AsyncStorage.getItem(STORAGE_KEY);
    return tests ? JSON.parse(tests) : [];
  } catch (error) {
    console.error('Error fetching tests:', error);
    return [];
  }
};

export const getTestById = async (id) => {
  const tests = await getTests();
  const targetId = normalizeId(id);
  return tests.find((t) => normalizeId(t.id) === targetId) ?? null;
};

export const deleteTest = async (id) => {
  try {
    const existingTests = await getTests();
    const targetId = normalizeId(id);
    const filteredTests = existingTests.filter((t) => normalizeId(t.id) !== targetId);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(filteredTests));
    return true;
  } catch (error) {
    console.error('Error deleting test:', error);
    return false;
  }
};
