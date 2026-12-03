import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { HudHeader } from './components/HudHeader.jsx';
import { FridgeScreen } from './components/FridgeScreen.jsx';
import { CraftingTableScreen } from './components/CraftingTableScreen.jsx';
import { RecipesScreen } from './components/RecipesScreen.jsx';
import { GroceryScreen } from './components/GroceryScreen.jsx';
import { RecipeDetailModal } from './components/RecipeDetailModal.jsx';
import { ScanReceiptModal } from './components/ScanReceiptModal.jsx';
import { KitchenSetupModal } from './components/KitchenSetupModal.jsx';
import { AchievementsModal } from './components/AchievementsModal.jsx';
import { ChefMascot } from './components/ChefMascot.jsx';
import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import { AuthScreen } from './components/AuthScreen.jsx';
import { AccountModal } from './components/AccountModal.jsx';
import { ChefChat } from './components/ChefChat.jsx';
import { RecipeEditModal } from './components/RecipeEditModal.jsx';
import { PixelSprite } from './components/PixelSprite.jsx';
import {
  EQUIPMENT_OPTIONS,
  INGREDIENT_CATALOG,
  LOCATIONS,
  resolveIngredientMeta,
} from './data/catalog.js';
import { getCuratedRecipes } from './lib/recipeService.js';
import {
  deductIngredientsFromFridge,
  getExpiringItems,
  isRecipeCompatibleWithGear,
  matchRecipeWithFridge,
} from './utils/matching.js';
import {
  completeGoogleRedirect,
  continueAsGuest,
  createSharedRoom,
  generateRoomCode,
  getOrCreateLocalUid,
  isAuthConfigured,
  isValidRoomCodeFormat,
  joinSharedRoom,
  pushSharedRoom,
  pushUserProfile,
  signOutUser,
  subscribeAuthState,
  subscribeSharedRoom,
  subscribeUserProfile,
} from './lib/firebase.js';
import { sfx } from './lib/soundFX.js';

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

function mergeCustomRecipes(localList, remoteList) {
  const byId = new Map();
  for (const recipe of Array.isArray(localList) ? localList : []) {
    if (recipe?.id) byId.set(String(recipe.id), recipe);
  }
  for (const recipe of Array.isArray(remoteList) ? remoteList : []) {
    if (!recipe?.id) continue;
    const id = String(recipe.id);
    const existing = byId.get(id);
    if (!existing || (Number(recipe.updatedAt) || 0) >= (Number(existing.updatedAt) || 0)) {
      byId.set(id, recipe);
    }
  }
  return [...byId.values()];
}

function sameRecipeList(a, b) {
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

export function App() {
  const [activeTab, setActiveTab] = useState('fridge');
  const [currentUid, setCurrentUid] = useState(() => getOrCreateLocalUid());
  const [authStatus, setAuthStatus] = useState(() => (isAuthConfigured() ? 'loading' : 'offline'));
  const [authUser, setAuthUser] = useState(null);
  const [profileReady, setProfileReady] = useState(true);
  const [guestMode, setGuestMode] = useState(() => readStorage('cookcraft_guestMode_v1', false));
  const [authScreenOpen, setAuthScreenOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [chefChatOpen, setChefChatOpen] = useState(false);
  const [displayName, setDisplayName] = useState(() =>
    readStorage('cookcraft_displayName_v2', 'You')
  );

  // Clean zero-mock initial state (persisted to Firestore + localStorage offline cache)
  const [fridge, setFridge] = useState(() => readStorage('cookcraft_fridge_v2', []));
  const [groceryList, setGroceryList] = useState(() =>
    readStorage('cookcraft_groceryList_v2', [])
  );
  const [xp, setXp] = useState(() => {
    const stored = readStorage('cookcraft_xp_v2', 0);
    return typeof stored === 'number' && !Number.isNaN(stored) ? stored : 0;
  });
  const [zeroWasteStreak, setZeroWasteStreak] = useState(() =>
    readStorage('cookcraft_zeroWasteStreak_v2', 0)
  );
  const [cookedCount, setCookedCount] = useState(() =>
    readStorage('cookcraft_cookedCount_v2', 0)
  );
  const [savedRecipeIds, setSavedRecipeIds] = useState(() =>
    readStorage('cookcraft_savedRecipeIds_v2', [])
  );
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('cookcraft_darkMode') === 'true';
    } catch {
      return false;
    }
  });

  const [locationId, setLocationId] = useState(() =>
    readStorage('cookcraft_location_v2', 'hostel')
  );
  const [selectedGear, setSelectedGear] = useState(() =>
    readStorage('cookcraft_gear_v2', ['kettle', 'single-burner', 'no-cook'])
  );

  const [roomCode, setRoomCode] = useState(() => {
    const uid = getOrCreateLocalUid();
    const stored =
      readStorage(`cookcraft_roomCode_v2_${uid}`, '') || readStorage('cookcraft_roomCode_v2', '');
    return isValidRoomCodeFormat(stored) ? stored : generateRoomCode();
  });
  const [allowAutoCreateRoom, setAllowAutoCreateRoom] = useState(true);
  const [roomNotice, setRoomNotice] = useState('');
  const [roomMembers, setRoomMembers] = useState(() => ({
    [getOrCreateLocalUid()]: readStorage('cookcraft_displayName_v2', 'You'),
  }));
  const [syncStatus, setSyncStatus] = useState({
    mode: 'local',
    connected: false,
    code: '',
    label: 'OFFLINE CACHE',
  });

  // Curated catalog plus the cook's own saved versions (localStorage + Firestore).
  const curatedRecipes = useMemo(() => getCuratedRecipes(), []);
  const [customRecipes, setCustomRecipes] = useState(() => {
    const stored = readStorage('cookcraft_customRecipes_v1', []);
    return Array.isArray(stored) ? stored.filter((recipe) => recipe && recipe.id) : [];
  });

  const recipes = useMemo(() => {
    const customById = new Map(customRecipes.map((recipe) => [String(recipe.id), recipe]));
    const curatedIds = new Set(curatedRecipes.map((recipe) => String(recipe.id)));
    const merged = curatedRecipes.map((recipe) => customById.get(String(recipe.id)) || recipe);
    for (const recipe of customRecipes) {
      if (!curatedIds.has(String(recipe.id))) merged.push(recipe);
    }
    return merged;
  }, [curatedRecipes, customRecipes]);

  const [recipesTabOverride, setRecipesTabOverride] = useState({
    tab: 'All',
    key: '',
    triggerId: 0,
  });
  const [sfxMuted, setSfxMuted] = useState(() => sfx.isMuted());

  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [editingRecipe, setEditingRecipe] = useState(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [kitchenSetupOpen, setKitchenSetupOpen] = useState(false);
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const toastTimerRef = useRef(null);
  const applyingRemoteUserRef = useRef(false);
  const applyingRemoteRoomRef = useRef(false);
  const roomVersionRef = useRef(null);
  const hasLocalRoomSyncRef = useRef(false);
  const modalHistoryPushedRef = useRef(false);
  const latestFridgeRef = useRef(fridge);
  const latestGroceryRef = useRef(groceryList);
  latestFridgeRef.current = fridge;
  latestGroceryRef.current = groceryList;

  const showToast = (message, sprite = 'star') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, sprite, id: Date.now() });
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  };

  // Offline localStorage caching
  useEffect(() => {
    writeStorage('cookcraft_displayName_v2', displayName);
  }, [displayName]);

  useEffect(() => {
    writeStorage('cookcraft_fridge_v2', fridge);
  }, [fridge]);

  useEffect(() => {
    writeStorage('cookcraft_groceryList_v2', groceryList);
  }, [groceryList]);

  useEffect(() => {
    writeStorage('cookcraft_xp_v2', xp);
  }, [xp]);

  useEffect(() => {
    writeStorage('cookcraft_zeroWasteStreak_v2', zeroWasteStreak);
  }, [zeroWasteStreak]);

  useEffect(() => {
    writeStorage('cookcraft_cookedCount_v2', cookedCount);
  }, [cookedCount]);

  useEffect(() => {
    writeStorage('cookcraft_savedRecipeIds_v2', savedRecipeIds);
  }, [savedRecipeIds]);

  useEffect(() => {
    writeStorage('cookcraft_customRecipes_v1', customRecipes);
  }, [customRecipes]);

  useEffect(() => {
    writeStorage('cookcraft_location_v2', locationId);
  }, [locationId]);

  useEffect(() => {
    writeStorage('cookcraft_gear_v2', selectedGear);
  }, [selectedGear]);

  useEffect(() => {
    writeStorage(`cookcraft_roomCode_v2_${currentUid}`, roomCode);
  }, [roomCode, currentUid]);

  // Auth state: real account, guest (anonymous), or offline local-only.
  useEffect(() => {
    const unsub = subscribeAuthState(({ status, uid, user }) => {
      setAuthStatus(status);
      setAuthUser(user || null);
      if (uid) {
        setCurrentUid(uid);
        setRoomMembers((prev) => ({
          ...prev,
          [uid]: user?.displayName || prev[uid] || 'You',
        }));
      }
      if (status === 'authenticated' || status === 'anonymous') {
        setAuthScreenOpen(false);
      }
    });
    return () => unsub();
  }, []);

  // Items added before signing in carry the old local uid. Adopt them when the
  // identity changes, otherwise the Fridge tab shows stock that matching and the
  // chef cannot see (they filter by ownerId === currentUid).
  useEffect(() => {
    setFridge((prev) => {
      let changed = false;
      const next = prev.map((item) => {
        const owner = String(item?.ownerId || '');
        if (!owner || owner.startsWith('local-')) {
          changed = true;
          return { ...item, ownerId: currentUid };
        }
        return item;
      });
      return changed ? next : prev;
    });
  }, [currentUid]);

  // Finish a Google redirect sign-in (Android WebView, or a blocked popup).
  useEffect(() => {
    let cancelled = false;
    completeGoogleRedirect().then((res) => {
      if (cancelled) return;
      if (res?.ok === false && res?.message) {
        showToast(res.message, 'alert');
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Adopt the account display name the first time a real user signs in.
  useEffect(() => {
    const remoteName = authUser?.displayName;
    if (authStatus !== 'authenticated' || !remoteName) return;
    setDisplayName((prev) => (prev === 'You' || !prev ? remoteName.slice(0, 14) : prev));
  }, [authStatus, authUser]);

  useEffect(() => {
    writeStorage('cookcraft_guestMode_v1', guestMode);
  }, [guestMode]);

  // Each identity (guest device, anonymous session, real account) keeps its own
  // room code, so signing in never drops you into someone else's room.
  const roomUidRef = useRef(currentUid);
  useEffect(() => {
    if (roomUidRef.current === currentUid) return;
    roomUidRef.current = currentUid;
    const stored = readStorage(`cookcraft_roomCode_v2_${currentUid}`, '');
    setRoomCode(isValidRoomCodeFormat(stored) ? stored : generateRoomCode());
    setAllowAutoCreateRoom(true);
  }, [currentUid]);

  // Wait briefly for the account profile to load before syncing, so a returning
  // user joins their saved room instead of creating a fresh one.
  useEffect(() => {
    if (authStatus !== 'authenticated') {
      setProfileReady(true);
      return undefined;
    }
    setProfileReady(false);
    const timer = setTimeout(() => setProfileReady(true), 1200);
    return () => clearTimeout(timer);
  }, [authStatus, currentUid]);

  // Firestore User Profile Sync (users/{uid})
  // Note: xp, zeroWasteStreak, and cookedCount are intentionally local-only (localStorage)
  // and are not synced or written to Firestore.
  useEffect(() => {
    if (!currentUid || currentUid.startsWith('local-')) return;
    const unsub = subscribeUserProfile(currentUid, {
      onRemoteProfile: (data) => {
        applyingRemoteUserRef.current = true;
        setProfileReady(true);
        if (typeof data.displayName === 'string' && data.displayName.trim()) {
          setDisplayName(data.displayName);
        }
        if (typeof data.locationId === 'string') setLocationId(data.locationId);
        if (Array.isArray(data.selectedGear)) setSelectedGear(data.selectedGear);
        if (Array.isArray(data.savedRecipeIds)) setSavedRecipeIds(data.savedRecipeIds);
        if (Array.isArray(data.customRecipes)) {
          setCustomRecipes((prev) => {
            const merged = mergeCustomRecipes(prev, data.customRecipes);
            return sameRecipeList(prev, merged) ? prev : merged;
          });
        }
        if (typeof data.roomCode === 'string' && isValidRoomCodeFormat(data.roomCode)) {
          setRoomCode(data.roomCode);
        }
        setTimeout(() => {
          applyingRemoteUserRef.current = false;
        }, 60);
      },
    });
    return () => unsub();
  }, [currentUid]);

  useEffect(() => {
    if (applyingRemoteUserRef.current || !profileReady) return;
    pushUserProfile(currentUid, {
      displayName,
      locationId,
      selectedGear,
      savedRecipeIds,
      customRecipes,
      roomCode,
    });
  }, [
    currentUid,
    displayName,
    locationId,
    selectedGear,
    savedRecipeIds,
    customRecipes,
    roomCode,
    profileReady,
  ]);

  // Firestore Shared Room Sync (rooms/{roomCode}) with optimistic version check
  useEffect(() => {
    if (!profileReady) return undefined;
    const unsub = subscribeSharedRoom(roomCode, {
      uid: currentUid,
      displayName,
      initialFridge: latestFridgeRef.current,
      initialGroceryList: latestGroceryRef.current,
      autoCreateIfPersonal: allowAutoCreateRoom,
      onStatus: setSyncStatus,
      onVersion: (v) => {
        roomVersionRef.current = v;
      },
      onRemoteData: ({
        fridge: remoteFridge,
        groceryList: remoteGrocery,
        members,
        version,
        reloadedFromRoom,
      }) => {
        applyingRemoteRoomRef.current = true;
        if (typeof version === 'number') roomVersionRef.current = version;
        if (remoteFridge) setFridge(remoteFridge);
        if (remoteGrocery) setGroceryList(remoteGrocery);
        if (members) setRoomMembers((prev) => ({ ...prev, ...members }));
        if (reloadedFromRoom && hasLocalRoomSyncRef.current) {
          setRoomNotice('Reloaded from room — synced roommate update.');
          showToast('Reloaded from room', 'users');
        }
        setTimeout(() => {
          applyingRemoteRoomRef.current = false;
        }, 60);
      },
    });
    return () => unsub();
  }, [roomCode, currentUid, allowAutoCreateRoom, profileReady]);

  useEffect(() => {
    if (applyingRemoteRoomRef.current || !profileReady) return;
    hasLocalRoomSyncRef.current = true;
    const nextMembers = { ...roomMembers, [currentUid]: displayName };
    pushSharedRoom(
      roomCode,
      {
        fridge,
        groceryList,
        members: nextMembers,
        expectedVersion: roomVersionRef.current,
      },
      currentUid
    ).then((res) => {
      if (res?.status === 'ok' && typeof res.version === 'number') {
        roomVersionRef.current = res.version;
      } else if (res?.status === 'conflict' && res.remoteData) {
        applyingRemoteRoomRef.current = true;
        roomVersionRef.current = res.serverVersion;
        setFridge(res.remoteData.fridge);
        setGroceryList(res.remoteData.groceryList);
        setRoomMembers((prev) => ({ ...prev, ...res.remoteData.members }));
        setRoomNotice('Reloaded from room (concurrent roommate edit detected).');
        showToast('Reloaded from room', 'users');
        setTimeout(() => {
          applyingRemoteRoomRef.current = false;
        }, 60);
      }
    });
  }, [fridge, groceryList, roomCode, currentUid, displayName, profileReady]);

  // Local cache cleanup for removed external dishes
  useEffect(() => {
    try {
      localStorage.removeItem('cookcraft_mealdb_cache_v1');
      localStorage.removeItem('cookcraft_mealdb_cache_v2');
      localStorage.removeItem('cookcraft_mealdb_cache_v3');
    } catch {
      // Ignore
    }
  }, []);

  // Global 8-bit click sound for pixel buttons
  useEffect(() => {
    const handleGlobalPixelClick = (e) => {
      const btn = e.target?.closest?.('.pixel-btn');
      if (!btn || btn.disabled) return;
      if (btn.getAttribute('data-sfx') === 'custom') return;
      sfx.click();
    };
    document.addEventListener('click', handleGlobalPixelClick);
    return () => document.removeEventListener('click', handleGlobalPixelClick);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('cookcraft_darkMode', String(darkMode));
    } catch {
      // Ignore
    }
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const hasOpenModal = Boolean(
    selectedRecipe ||
      editingRecipe ||
      scannerOpen ||
      kitchenSetupOpen ||
      achievementsOpen ||
      accountOpen ||
      chefChatOpen
  );

  const closeTopModal = useCallback(() => {
    if (editingRecipe) {
      setEditingRecipe(null);
      return true;
    }
    if (scannerOpen) {
      setScannerOpen(false);
      return true;
    }
    if (selectedRecipe) {
      setSelectedRecipe(null);
      return true;
    }
    if (kitchenSetupOpen) {
      setKitchenSetupOpen(false);
      return true;
    }
    if (achievementsOpen) {
      setAchievementsOpen(false);
      return true;
    }
    if (accountOpen) {
      setAccountOpen(false);
      return true;
    }
    if (chefChatOpen) {
      setChefChatOpen(false);
      return true;
    }
    return false;
  }, [
    editingRecipe,
    scannerOpen,
    selectedRecipe,
    kitchenSetupOpen,
    achievementsOpen,
    accountOpen,
    chefChatOpen,
  ]);

  // Native @capacitor/app hardware back button + Web popstate/Escape modal dismissal
  useEffect(() => {
    if (hasOpenModal && !modalHistoryPushedRef.current) {
      window.history.pushState({ cookcraftModal: true }, '');
      modalHistoryPushedRef.current = true;
    } else if (!hasOpenModal && modalHistoryPushedRef.current) {
      modalHistoryPushedRef.current = false;
      if (window.history.state?.cookcraftModal) {
        window.history.back();
      }
    }
  }, [hasOpenModal]);

  useEffect(() => {
    const onPopState = () => {
      if (hasOpenModal) {
        modalHistoryPushedRef.current = false;
        closeTopModal();
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && hasOpenModal) {
        closeTopModal();
      }
    };

    window.addEventListener('popstate', onPopState);
    window.addEventListener('keydown', onKeyDown);

    let capListener = null;
    if (Capacitor.isNativePlatform()) {
      CapacitorApp.addListener('backButton', () => {
        if (closeTopModal()) return;
        if (activeTab !== 'fridge') {
          setActiveTab('fridge');
          return;
        }
        CapacitorApp.exitApp();
      }).then((handle) => {
        capListener = handle;
      });
    }

    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('keydown', onKeyDown);
      capListener?.remove?.();
    };
  }, [hasOpenModal, closeTopModal, activeTab]);

  // Active fridge items for matching: user's items + roommate items marked SHARED
  const activeFridgeForMatching = useMemo(() => {
    return fridge.filter((item) => item.ownerId === currentUid || Boolean(item.shared));
  }, [fridge, currentUid]);

  const expiringItems = useMemo(
    () => getExpiringItems(activeFridgeForMatching, 48),
    [activeFridgeForMatching]
  );

  const matchedRecipesAll = useMemo(() => {
    return recipes
      .map((recipe) => matchRecipeWithFridge(recipe, activeFridgeForMatching))
      .sort((a, b) => {
        if (b.matchPct !== a.matchPct) return b.matchPct - a.matchPct;
        if (b.usesExpiring !== a.usesExpiring) return Number(b.usesExpiring) - Number(a.usesExpiring);
        return a.recipe.cookTimeMinutes - b.recipe.cookTimeMinutes;
      });
  }, [recipes, activeFridgeForMatching]);

  const matchedRecipesForGear = useMemo(() => {
    return matchedRecipesAll.filter((m) => isRecipeCompatibleWithGear(m.recipe, selectedGear));
  }, [matchedRecipesAll, selectedGear]);

  const groceryKeysSet = useMemo(
    () => new Set(groceryList.map((g) => g.key)),
    [groceryList]
  );

  const activeLocationObj = LOCATIONS.find((l) => l.id === locationId) || LOCATIONS[0];
  const primaryGearObj =
    EQUIPMENT_OPTIONS.find((eq) => selectedGear.includes(eq.id)) || EQUIPMENT_OPTIONS[0];
  const locationGearLabel = `${activeLocationObj.shortLabel.toUpperCase()} • ${primaryGearObj.tag}${
    selectedGear.length > 1 ? ` +${selectedGear.length - 1}` : ''
  }`;

  // Honest local-only progression: XP, zeroWasteStreak, and cookedCount persist
  // solely in localStorage (not written to Firestore without a server scorer).
  const awardXp = (amount, reason) => {
    if (!amount) return;
    sfx.craftSuccess();
    setXp((prev) => {
      const next = prev + amount;
      const oldLevel = Math.floor(prev / 100) + 1;
      const newLevel = Math.floor(next / 100) + 1;
      if (newLevel > oldLevel) {
        showToast(`LEVEL UP! LVL ${newLevel}! (+${amount} XP)`, 'trophy');
      } else {
        showToast(`+${amount} XP — ${reason}`, 'star');
      }
      return next;
    });
  };

  const handleOpenScanner = () => {
    sfx.scanBeam();
    setScannerOpen(true);
  };

  const handleAuthSuccess = () => {
    setAuthScreenOpen(false);
    setGuestMode(false);
    showToast('Signed in — your kitchen is syncing.', 'check');
  };

  const handleContinueAsGuest = async () => {
    const res = await continueAsGuest();
    setGuestMode(true);
    setAuthScreenOpen(false);
    if (res.ok) {
      showToast('Cooking as guest — saved on this device', 'users');
    } else {
      showToast('Guest mode: saved on this device only', 'alert');
    }
  };

  const handleOpenAccount = () => {
    if (authStatus === 'authenticated' || authStatus === 'anonymous') {
      setAccountOpen(true);
    } else {
      setAuthScreenOpen(true);
    }
  };

  const handleOpenChef = () => {
    sfx.mascotChirp(expiringItems.length > 0);
    setChefChatOpen(true);
  };

  const handleSignOut = async () => {
    await signOutUser();
    setGuestMode(false);
    setAccountOpen(false);
    setActiveTab('fridge');
    showToast('Signed out', 'check');
  };

  const handleToggleSfxMute = () => {
    const muted = sfx.toggleMuted();
    setSfxMuted(muted);
    showToast(muted ? 'SFX Muted' : '8-Bit SFX On', muted ? 'speaker-off' : 'speaker-on');
  };

  const handleChangeRoomCode = async (rawCode) => {
    const candidate = String(rawCode || '').trim().toUpperCase();
    const res = await joinSharedRoom(candidate, { uid: currentUid, displayName });
    if (!res.ok) {
      showToast(res.message || 'Could not join room', 'alert');
      return;
    }
    setAllowAutoCreateRoom(false);
    roomVersionRef.current = null;
    setRoomNotice('');
    setRoomCode(res.code);
    showToast(res.offline ? res.message : `Joined room: ${res.code}`, 'fridge');
  };

  const handleGenerateRoomCode = async () => {
    const nextCode = generateRoomCode();
    const res = await createSharedRoom(nextCode, {
      uid: currentUid,
      displayName,
      fridge,
      groceryList,
    });
    if (!res.ok) {
      showToast(res.message || 'Could not create room', 'alert');
      return;
    }
    setAllowAutoCreateRoom(true);
    roomVersionRef.current = res.version || 1;
    setRoomNotice('');
    setRoomCode(res.code);
    showToast(`New Room: ${res.code}`, 'fridge');
  };

  const handleChangeDisplayName = (name) => {
    const clean = name.slice(0, 14);
    setDisplayName(clean);
    setRoomMembers((prev) => ({ ...prev, [currentUid]: clean || 'You' }));
  };

  const handleRescueDishFromMascot = (expiringItem) => {
    setRecipesTabOverride({
      tab: 'Rescue Quest',
      key: expiringItem?.key || '',
      triggerId: Date.now(),
    });
    setActiveTab('recipes');
  };

  const handleSelectLocation = (locId) => {
    setLocationId(locId);
    const loc = LOCATIONS.find((l) => l.id === locId);
    if (loc?.defaultGear) {
      setSelectedGear(loc.defaultGear);
    }
  };

  const handleToggleGear = (gearId) => {
    setSelectedGear((prev) => {
      if (gearId === 'no-cook') {
        return prev.includes('no-cook') && prev.length === 1 ? ['kettle'] : ['no-cook'];
      }
      const withoutNoCook = prev.filter((g) => g !== 'no-cook');
      if (withoutNoCook.includes(gearId)) {
        const next = withoutNoCook.filter((g) => g !== gearId);
        return next.length > 0 ? next : ['no-cook'];
      }
      return [...withoutNoCook, gearId];
    });
  };

  const handleAddIngredient = (itemInput) => {
    setFridge((prev) => {
      const existingIdx = prev.findIndex(
        (i) => i.ownerId === currentUid && i.key === itemInput.key
      );
      if (existingIdx >= 0) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          qty: Math.round((Number(updated[existingIdx].qty) + Number(itemInput.qty)) * 100) / 100,
          expiryHours: Math.min(updated[existingIdx].expiryHours, itemInput.expiryHours),
        };
        return updated;
      }
      return [
        {
          id: `${currentUid}-${itemInput.key}-${Date.now()}`,
          ownerId: currentUid,
          ownerName: displayName || 'You',
          shared: Boolean(itemInput.shared),
          pinned: false,
          ...itemInput,
        },
        ...prev,
      ];
    });
    showToast(`+${itemInput.qty} ${itemInput.unit} ${itemInput.name}`, itemInput.sprite);
  };

  const handleQuickAdd = (key, qty) => {
    const meta = INGREDIENT_CATALOG[key];
    if (!meta) return;
    handleAddIngredient({
      key: meta.key,
      name: meta.name,
      qty,
      unit: meta.unit,
      category: meta.category,
      sprite: meta.sprite,
      expiryHours: meta.expiryHours,
      shared: false,
    });
  };

  const handleStepQuantity = (id, delta) => {
    setFridge((prev) =>
      prev
        .map((item) => {
          if (item.id !== id) return item;
          const stepSize = item.unit === 'ml' || item.unit === 'g' ? 50 : 1;
          const nextQty = Math.max(0, Number(item.qty) + delta * stepSize);
          return { ...item, qty: nextQty };
        })
        .filter((item) => Number(item.qty) > 0)
    );
  };

  const handleRemoveFridgeItem = (id) => {
    setFridge((prev) => prev.filter((item) => item.id !== id));
  };

  const handleTogglePin = (id) => {
    setFridge((prev) => {
      const target = prev.find((i) => i.id === id);
      if (!target) return prev;
      if (!target.pinned) {
        const pinnedCount = prev.filter((i) => i.pinned).length;
        if (pinnedCount >= 9) {
          showToast('Hotbar full (9/9)', 'alert');
          return prev;
        }
      }
      return prev.map((i) => (i.id === id ? { ...i, pinned: !i.pinned } : i));
    });
  };

  const handleToggleShared = (id) => {
    setFridge((prev) =>
      prev.map((item) => (item.id === id ? { ...item, shared: !item.shared } : item))
    );
  };

  const handleSetExpiryDays = (id, days) => {
    const hours = Math.max(24, Number(days) * 24);
    setFridge((prev) =>
      prev.map((item) => (item.id === id ? { ...item, expiryHours: hours } : item))
    );
  };

  const handleAddScannedItems = (items) => {
    items.forEach((item) => {
      const meta = resolveIngredientMeta(item.name);
      const days = Number(item.estimatedDaysToExpire ?? item.expiryDays) || 4;
      const expiryHours = Math.max(24, days * 24);
      const itemQty = Number(item.quantity ?? item.qty) || 1;
      setFridge((prev) => {
        const idx = prev.findIndex(
          (existing) => existing.ownerId === currentUid && existing.key === (item.key || meta.key)
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = {
            ...next[idx],
            qty: Number(next[idx].qty) + itemQty,
            expiryHours: Math.min(next[idx].expiryHours, expiryHours),
          };
          return next;
        }
        return [
          {
            id: `${currentUid}-${meta.key}-${Date.now()}-${Math.random()
              .toString(36)
              .slice(2, 6)}`,
            key: item.key || meta.key,
            name: item.name,
            qty: itemQty,
            unit: item.unit || meta.unit,
            category: item.category || meta.category,
            sprite: item.sprite || meta.sprite,
            expiryHours,
            ownerId: currentUid,
            ownerName: displayName || 'You',
            pinned: false,
            shared: false,
          },
          ...prev,
        ];
      });
    });
    awardXp(15, `Scanned ${items.length} items`);
  };

  const handleAddMissingToGrocery = (missingItem, recipeTitle = '') => {
    setGroceryList((prev) => {
      if (prev.some((g) => g.key === missingItem.key)) return prev;
      return [
        ...prev,
        {
          id: `groc-${missingItem.key}-${Date.now()}`,
          key: missingItem.key,
          name: missingItem.name,
          qty: missingItem.needQty || missingItem.qty || 1,
          unit: missingItem.unit || 'pcs',
          sprite: missingItem.sprite || resolveIngredientMeta(missingItem.name).sprite,
          recipeTitle,
          checked: false,
        },
      ];
    });
    showToast(`Added ${missingItem.name} to List`, 'bag');
  };

  const handleToggleGroceryChecked = (id) => {
    setGroceryList((prev) =>
      prev.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item))
    );
  };

  const handleRemoveGroceryItem = (id) => {
    setGroceryList((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearCheckedGrocery = () => {
    setGroceryList((prev) => prev.filter((item) => !item.checked));
  };

  const handleMoveCheckedToFridge = () => {
    const bought = groceryList.filter((item) => item.checked);
    if (!bought.length) return;
    bought.forEach((item) => {
      const meta = resolveIngredientMeta(item.name);
      handleAddIngredient({
        key: item.key || meta.key,
        name: item.name,
        qty: item.qty,
        unit: item.unit || meta.unit,
        category: meta.category,
        sprite: item.sprite || meta.sprite,
        expiryHours: meta.expiryHours,
        shared: false,
      });
    });
    setGroceryList((prev) => prev.filter((item) => !item.checked));
    awardXp(10, `Stocked ${bought.length} items`);
  };

  const handleToggleSaveRecipe = (recipeId) => {
    setSavedRecipeIds((prev) => {
      if (prev.includes(recipeId)) {
        showToast('Removed from saved', 'star');
        return prev.filter((id) => id !== recipeId);
      }
      showToast('Saved recipe!', 'heart');
      return [...prev, recipeId];
    });
  };

  const handleSaveCustomRecipe = (nextRecipe) => {
    if (!nextRecipe?.id) return;
    setCustomRecipes((prev) => {
      const index = prev.findIndex((recipe) => String(recipe.id) === String(nextRecipe.id));
      if (index >= 0) {
        const next = [...prev];
        next[index] = nextRecipe;
        return next;
      }
      return [...prev, nextRecipe];
    });
    setSelectedRecipe(nextRecipe);
    setEditingRecipe(null);
    showToast('Saved your version', 'check');
  };

  const handleResetCustomRecipe = (recipeId) => {
    setCustomRecipes((prev) =>
      prev.filter((recipe) => String(recipe.id) !== String(recipeId))
    );
    const original = curatedRecipes.find(
      (recipe) => String(recipe.id) === String(recipeId)
    );
    if (original) setSelectedRecipe(original);
    setEditingRecipe(null);
    showToast('Original recipe restored', 'check');
  };

  const handleMarkCooked = (recipe, matchInfo) => {
    setFridge((prev) => deductIngredientsFromFridge(prev, recipe, currentUid));
    const bonus = matchInfo?.usesExpiring ? 25 : 0;
    const nextStreak = zeroWasteStreak + 1;
    setZeroWasteStreak(nextStreak);
    setCookedCount((c) => c + 1);
    awardXp(recipe.xp + bonus, `${recipe.title} • Streak ${nextStreak}!`);
  };

  const selectedRecipeMatch = useMemo(() => {
    if (!selectedRecipe) return null;
    return matchRecipeWithFridge(selectedRecipe, activeFridgeForMatching);
  }, [selectedRecipe, activeFridgeForMatching]);

  // Auth gate: only when Firebase is configured and the user is not signed in
  // and has not chosen guest mode. Offline builds go straight to the app.
  const showAuthGate = authStatus === 'signedOut' && !guestMode;

  if (authStatus === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5E6D3] pixel-bg-grid dark:bg-[#181715]">
        <div className="pixel-box flex items-center gap-3 bg-[#F9FAFB] px-5 py-4 dark:bg-[#24211E]">
          <PixelSprite name="clock" size={22} />
          <span className="font-pixel-ui text-xs font-bold text-[#2C241E] dark:text-[#F5E6D3]">
            LOADING YOUR KITCHEN…
          </span>
        </div>
      </div>
    );
  }

  if (authScreenOpen || showAuthGate) {
    return (
      <AuthScreen
        isConfigured={isAuthConfigured()}
        closable={!showAuthGate}
        onClose={() => setAuthScreenOpen(false)}
        onGuest={handleContinueAsGuest}
        onSuccess={handleAuthSuccess}
        initialEmail={authUser?.email || ''}
      />
    );
  }

  return (
    <div className="min-h-screen pb-24 lg:pb-10">
      <HudHeader
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        xp={xp}
        zeroWasteStreak={zeroWasteStreak}
        groceryCount={groceryList.filter((g) => !g.checked).length}
        expiringCount={expiringItems.length}
        locationGearLabel={locationGearLabel}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        sfxMuted={sfxMuted}
        onToggleSfxMute={handleToggleSfxMute}
        onOpenKitchenSetup={() => setKitchenSetupOpen(true)}
        onOpenAchievements={() => setAchievementsOpen(true)}
        account={{
          status: authStatus,
          displayName,
          email: authUser?.email || '',
          photoURL: authUser?.photoURL || '',
        }}
        onOpenAccount={handleOpenAccount}
        onOpenChef={handleOpenChef}
      />

      {toast ? (
        <div
          role="status"
          className="fixed right-4 top-20 z-50 pixel-box flex items-center gap-2.5 bg-[#6BAF5D] px-4 py-2 text-[#F9FAFB]"
        >
          <PixelSprite name={toast.sprite} size={17} />
          <span className="font-pixel-ui text-xs font-bold">{toast.message}</span>
        </div>
      ) : null}

      <main className="mx-auto max-w-7xl px-3 py-5 sm:px-6">
        <ErrorBoundary resetKey={activeTab} onResetToFridge={() => setActiveTab('fridge')}>
          {activeTab === 'fridge' && (
            <FridgeScreen
              allFridgeItems={fridge}
              currentUid={currentUid}
              displayName={displayName}
              onChangeDisplayName={handleChangeDisplayName}
              roomMembers={roomMembers}
              roomCode={roomCode}
              onChangeRoomCode={handleChangeRoomCode}
              onGenerateRoomCode={handleGenerateRoomCode}
              syncStatus={syncStatus}
              roomNotice={roomNotice}
              onDismissRoomNotice={() => setRoomNotice('')}
              onStepQuantity={handleStepQuantity}
              onRemoveItem={handleRemoveFridgeItem}
              onTogglePin={handleTogglePin}
              onToggleShared={handleToggleShared}
              onSetExpiryDays={handleSetExpiryDays}
              onAddIngredient={handleAddIngredient}
              onQuickAdd={handleQuickAdd}
              onOpenScanner={handleOpenScanner}
              expiringItems={expiringItems}
              onOpenRescueRecipes={() => handleRescueDishFromMascot(expiringItems[0])}
            />
          )}

          {activeTab === 'craft' && (
            <CraftingTableScreen
              fridgeItems={activeFridgeForMatching}
              recipes={recipes}
              onSelectRecipe={setSelectedRecipe}
              onAddMissingToGrocery={handleAddMissingToGrocery}
              groceryKeysSet={groceryKeysSet}
            />
          )}

          {activeTab === 'recipes' && (
            <RecipesScreen
              matchedRecipesAll={matchedRecipesAll}
              selectedGear={selectedGear}
              savedRecipeIds={savedRecipeIds}
              onToggleSaveRecipe={handleToggleSaveRecipe}
              onSelectRecipe={setSelectedRecipe}
              onAddMissingToGrocery={handleAddMissingToGrocery}
              groceryKeysSet={groceryKeysSet}
              initialCategoryTab={recipesTabOverride.tab}
              rescueFocusKey={recipesTabOverride.key}
              rescueTriggerId={recipesTabOverride.triggerId}
            />
          )}

          {activeTab === 'grocery' && (
            <GroceryScreen
              groceryList={groceryList}
              onAddGroceryItem={(item) =>
                handleAddMissingToGrocery(
                  { ...item, needQty: item.qty },
                  item.recipeTitle
                )
              }
              onToggleChecked={handleToggleGroceryChecked}
              onRemoveItem={handleRemoveGroceryItem}
              onClearChecked={handleClearCheckedGrocery}
              onMoveCheckedToFridge={handleMoveCheckedToFridge}
            />
          )}
        </ErrorBoundary>
      </main>

      <RecipeDetailModal
        recipe={selectedRecipe}
        matchInfo={selectedRecipeMatch}
        isSaved={selectedRecipe ? savedRecipeIds.includes(selectedRecipe.id) : false}
        isCustomized={Boolean(selectedRecipe?.customized)}
        onToggleSave={handleToggleSaveRecipe}
        onEditRecipe={() => setEditingRecipe(selectedRecipe)}
        onClose={() => setSelectedRecipe(null)}
        onMarkCooked={handleMarkCooked}
        onAddMissingToGrocery={handleAddMissingToGrocery}
        groceryKeysSet={groceryKeysSet}
      />

      <RecipeEditModal
        recipe={editingRecipe}
        isCustomized={Boolean(
          editingRecipe?.customized ||
            customRecipes.some(
              (recipe) => String(recipe.id) === String(editingRecipe?.id)
            )
        )}
        onSave={handleSaveCustomRecipe}
        onReset={handleResetCustomRecipe}
        onClose={() => setEditingRecipe(null)}
      />

      <ScanReceiptModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onAddScannedItems={handleAddScannedItems}
        ownerLabel={displayName}
      />

      <KitchenSetupModal
        isOpen={kitchenSetupOpen}
        onClose={() => setKitchenSetupOpen(false)}
        locationId={locationId}
        onSelectLocation={handleSelectLocation}
        selectedGear={selectedGear}
        onToggleGear={handleToggleGear}
        matchedCount={matchedRecipesForGear.length}
      />

      <AchievementsModal
        isOpen={achievementsOpen}
        onClose={() => setAchievementsOpen(false)}
        xp={xp}
        zeroWasteStreak={zeroWasteStreak}
        cookedCount={cookedCount}
        savedItemsCount={savedRecipeIds.length}
        fridgeCount={activeFridgeForMatching.length}
      />

      <AccountModal
        isOpen={accountOpen}
        onClose={() => setAccountOpen(false)}
        user={authUser}
        onSignOut={handleSignOut}
        onCreateAccount={() => {
          setAccountOpen(false);
          setAuthScreenOpen(true);
        }}
      />

      <ChefChat
        isOpen={chefChatOpen}
        onClose={() => setChefChatOpen(false)}
        fridge={activeFridgeForMatching}
        gear={selectedGear}
        recipes={recipes}
        displayName={displayName}
        onOpenRecipe={(recipe) => {
          setChefChatOpen(false);
          setSelectedRecipe(recipe);
        }}
      />

      <ChefMascot
        expiringItems={expiringItems}
        onRescueDish={handleRescueDishFromMascot}
        onOpenChat={handleOpenChef}
        visible={activeTab === 'fridge' && !hasOpenModal}
      />
    </div>
  );
}

export default App;
