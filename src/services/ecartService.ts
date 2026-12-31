import {
  EmailAuthProvider,
  linkWithCredential,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendPasswordResetEmail,
  updateEmail,
  updatePassword,
  updateProfile,
  verifyBeforeUpdateEmail,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  DocumentReference,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { buildStarterItems, buildStarterRecipes, DEFAULT_CATEGORIES } from '../data/defaults';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  hashEmail,
  OperationType,
} from '../firebase';
import {
  CategoryIconKey,
  RecipeIngredient,
  ShoppingSpace,
  StoreIconKey,
  StorePlace,
  UserProfile,
} from '../types/ecart';

const USERNAME_REGEX = /^[a-zA-Z0-9_.]{2,30}$/;

export function normalizeUsername(raw: string): string {
  return raw.trim().replace(/^@+/, '');
}

export function validateUsernameFormat(raw: string): string | null {
  const clean = normalizeUsername(raw);
  if (!USERNAME_REGEX.test(clean)) {
    return 'Use de 2 a 30 caracteres (letras, números, ponto ou underline).';
  }
  return null;
}

export function friendshipDocId(uidA: string, uidB: string): string {
  return uidA < uidB ? `${uidA}_${uidB}` : `${uidB}_${uidA}`;
}

export async function isUsernameAvailable(username: string): Promise<boolean> {
  const clean = normalizeUsername(username).toLowerCase();
  const path = `usernames/${clean}`;
  try {
    const snap = await getDoc(doc(db, 'usernames', clean));
    return !snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: String(data.uid),
      username: String(data.username),
      usernameLower: String(data.usernameLower),
      email: String(data.email),
      photoDataUrl: typeof data.photoDataUrl === 'string' ? data.photoDataUrl : null,
      dietTags: Array.isArray(data.dietTags)
        ? data.dietTags.filter((t): t is string => typeof t === 'string')
        : [],
      customStores: Array.isArray(data.customStores)
        ? data.customStores
            .filter(
              (s): s is Record<string, unknown> =>
                Boolean(s) && typeof s === 'object' && typeof s.name === 'string' && typeof s.id === 'string'
            )
            .map((s) => ({
              id: String(s.id).slice(0, 64),
              name: String(s.name).slice(0, 60),
              icon: (typeof s.icon === 'string' ? s.icon : 'store') as StoreIconKey,
            }))
        : undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateUserPhoto(
  uid: string,
  photoDataUrl: string | null
): Promise<void> {
  const safePhoto = photoDataUrl && photoDataUrl.length <= 150000 ? photoDataUrl : null;
  if (photoDataUrl && !safePhoto) {
    throw new Error('A imagem ficou grande demais. Tente escolher outra foto.');
  }
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      photoDataUrl: safePhoto,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserDietTags(
  uid: string,
  tags: string[]
): Promise<string[]> {
  const sanitized: string[] = [];
  const seen = new Set<string>();
  for (const raw of tags) {
    const clean = raw.trim().slice(0, 40);
    const key = clean.toLowerCase();
    if (clean && !seen.has(key)) {
      seen.add(key);
      sanitized.push(clean);
    }
    if (sanitized.length >= 20) break;
  }

  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      dietTags: sanitized,
      updatedAt: serverTimestamp(),
    });
    return sanitized;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserStores(
  uid: string,
  stores: StorePlace[]
): Promise<StorePlace[]> {
  const sanitized: StorePlace[] = [];
  const seenNames = new Set<string>();

  for (const raw of stores) {
    const cleanName = raw.name.trim().slice(0, 60);
    const cleanId = raw.id.trim().slice(0, 64) || `store_${Date.now()}_${sanitized.length}`;
    const cleanIcon = (raw.icon || 'store').slice(0, 30) as StoreIconKey;
    const key = cleanName.toLowerCase();
    if (cleanName && !seenNames.has(key)) {
      seenNames.add(key);
      sanitized.push({
        id: cleanId,
        name: cleanName,
        icon: cleanIcon,
      });
    }
    if (sanitized.length >= 30) break;
  }

  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      customStores: sanitized,
      updatedAt: serverTimestamp(),
    });
    return sanitized;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserUsername(
  currentUser: UserProfile,
  rawUsername: string,
  spaces: ShoppingSpace[]
): Promise<UserProfile> {
  const formatErr = validateUsernameFormat(rawUsername);
  if (formatErr) {
    throw new Error(formatErr);
  }

  const nextUsername = normalizeUsername(rawUsername);
  const nextLower = nextUsername.toLowerCase();
  const prevLower = currentUser.usernameLower;

  if (nextUsername === currentUser.username) {
    return currentUser;
  }

  const targetRef = doc(db, 'usernames', nextLower);
  const existingSnap = await getDoc(targetRef);
  if (existingSnap.exists() && existingSnap.data().uid !== currentUser.uid) {
    throw new Error('Esse @usuário já está em uso por outra pessoa.');
  }

  if (nextLower !== prevLower && !existingSnap.exists()) {
    try {
      await setDoc(targetRef, {
        uid: currentUser.uid,
        username: nextUsername,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `usernames/${nextLower}`);
    }
  }

  try {
    await updateDoc(doc(db, 'users', currentUser.uid), {
      username: nextUsername,
      usernameLower: nextLower,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${currentUser.uid}`);
  }

  const emailHash = await hashEmail(currentUser.email);
  try {
    await setDoc(doc(db, 'emailHashes', emailHash), {
      uid: currentUser.uid,
      username: nextUsername,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `emailHashes/${emailHash}`);
  }

  if (nextLower !== prevLower) {
    try {
      await deleteDoc(doc(db, 'usernames', prevLower));
    } catch {
      // Old username entry cleanup is best-effort
    }
  }

  if (auth.currentUser) {
    try {
      await updateProfile(auth.currentUser, { displayName: nextUsername });
    } catch {
      // Auth displayName sync is best-effort
    }
  }

  // Update member username inside all user's spaces so assignees stay up to date
  await Promise.all(
    spaces.map(async (space) => {
      try {
        await updateDoc(doc(db, 'spaces', space.id, 'members', currentUser.uid), {
          username: nextUsername,
        });
      } catch {
        // Ignore if member doc does not exist yet
      }
    })
  );

  return {
    ...currentUser,
    username: nextUsername,
    usernameLower: nextLower,
  };
}

export async function syncUserEmailIfChanged(
  profile: UserProfile,
  authEmail: string | null | undefined
): Promise<UserProfile> {
  const cleanAuthEmail = authEmail?.trim();
  if (!cleanAuthEmail || cleanAuthEmail.toLowerCase() === profile.email.toLowerCase()) {
    return profile;
  }

  try {
    const oldHash = await hashEmail(profile.email);
    const newHash = await hashEmail(cleanAuthEmail);
    await updateDoc(doc(db, 'users', profile.uid), {
      email: cleanAuthEmail.slice(0, 160),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'emailHashes', newHash), {
      uid: profile.uid,
      username: profile.username,
      updatedAt: serverTimestamp(),
    });
    if (oldHash !== newHash) {
      await deleteDoc(doc(db, 'emailHashes', oldHash)).catch(() => {});
    }
    return {
      ...profile,
      email: cleanAuthEmail,
    };
  } catch {
    return profile;
  }
}

export async function changeUserEmail(
  currentUser: UserProfile,
  newEmailRaw: string,
  currentPassword: string
): Promise<{ status: 'updated' | 'verification_sent'; email: string }> {
  const fbUser = auth.currentUser;
  if (!fbUser) throw new Error('Faça login novamente para alterar o e-mail.');

  const newEmail = newEmailRaw.trim();
  if (!newEmail || !newEmail.includes('@')) {
    throw new Error('Digite um novo e-mail válido.');
  }
  if (newEmail.toLowerCase() === currentUser.email.toLowerCase()) {
    throw new Error('Esse já é o seu e-mail atual.');
  }

  const hasPasswordProvider = fbUser.providerData.some((p) => p.providerId === 'password');
  if (hasPasswordProvider) {
    if (!currentPassword) {
      throw new Error('Informe sua senha atual para confirmar a alteração.');
    }
    const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
    await reauthenticateWithCredential(fbUser, credential);
  }

  try {
    await updateEmail(fbUser, newEmail);
    await syncUserEmailIfChanged(currentUser, newEmail);
    return { status: 'updated', email: newEmail };
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'auth/operation-not-allowed') {
      await verifyBeforeUpdateEmail(fbUser, newEmail);
      return { status: 'verification_sent', email: newEmail };
    }
    throw err;
  }
}

export async function changeUserPassword(
  currentUser: UserProfile,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser) throw new Error('Faça login novamente para alterar a senha.');

  if (newPassword.length < 6) {
    throw new Error('A nova senha precisa ter pelo menos 6 caracteres.');
  }

  const hasPasswordProvider = fbUser.providerData.some((p) => p.providerId === 'password');
  if (!hasPasswordProvider) {
    throw new Error(
      'Sua conta entra pelo Google. Use "Enviar link por e-mail" se quiser definir uma senha.'
    );
  }
  if (!currentPassword) {
    throw new Error('Informe sua senha atual.');
  }

  const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
  await reauthenticateWithCredential(fbUser, credential);
  await updatePassword(fbUser, newPassword);
}

export async function sendResetPasswordEmail(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function linkPasswordToGoogleAccount(
  email: string,
  newPassword: string
): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser) throw new Error('Faça login novamente para criar uma senha.');
  if (newPassword.length < 6) {
    throw new Error('A nova senha precisa ter pelo menos 6 caracteres.');
  }

  const credential = EmailAuthProvider.credential(email.trim(), newPassword);
  try {
    await linkWithCredential(fbUser, credential);
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'auth/requires-recent-login') {
      await reauthenticateWithPopup(fbUser, googleProvider);
      await linkWithCredential(fbUser, credential);
      return;
    }
    throw err;
  }
}

async function seedPersonalSpace(uid: string, username: string): Promise<void> {
  const personalSpaceId = `space_${uid}`;
  const spacePath = `spaces/${personalSpaceId}`;
  const spaceRef = doc(db, 'spaces', personalSpaceId);

  try {
    const spaceSnap = await getDoc(spaceRef);
    if (!spaceSnap.exists()) {
      await setDoc(spaceRef, {
        name: 'Minha Casa',
        ownerId: uid,
        memberIds: [uid],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const batch = writeBatch(db);
      batch.set(doc(db, 'spaces', personalSpaceId, 'members', uid), {
        uid,
        username,
        role: 'owner',
        memberIds: [uid],
        joinedAt: serverTimestamp(),
      });

      DEFAULT_CATEGORIES.forEach((cat) => {
        batch.set(doc(db, 'spaces', personalSpaceId, 'categories', cat.id), {
          name: cat.name,
          icon: cat.icon,
          isCustom: false,
          memberIds: [uid],
          createdAt: serverTimestamp(),
        });
      });

      buildStarterItems(uid, username).forEach((item) => {
        batch.set(doc(db, 'spaces', personalSpaceId, 'items', item.id), {
          name: item.name,
          shortDescription: item.shortDescription,
          store: item.store,
          categoryId: item.categoryId,
          checked: item.checked,
          checkedByUid: item.checkedByUid,
          checkedByUsername: item.checkedByUsername,
          assignedToUid: item.assignedToUid,
          assignedToUsername: item.assignedToUsername,
          addedByUid: item.addedByUid,
          addedByUsername: item.addedByUsername,
          sourceRecipeTitle: item.sourceRecipeTitle,
          memberIds: [uid],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      buildStarterRecipes(uid, username).forEach((recipe) => {
        batch.set(doc(db, 'spaces', personalSpaceId, 'recipes', recipe.id), {
          title: recipe.title,
          notes: recipe.notes,
          ingredients: recipe.ingredients,
          createdByUid: uid,
          createdByUsername: username,
          memberIds: [uid],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, spacePath);
  }
}

export async function completeUserOnboarding(
  uid: string,
  rawUsername: string,
  email: string
): Promise<UserProfile> {
  const username = normalizeUsername(rawUsername);
  const usernameLower = username.toLowerCase();

  const existingUsernameSnap = await getDoc(doc(db, 'usernames', usernameLower));
  if (existingUsernameSnap.exists() && existingUsernameSnap.data().uid !== uid) {
    throw new Error('Esse @usuário já está em uso por outra pessoa.');
  }

  const emailHash = await hashEmail(email);

  const userRef = doc(db, 'users', uid);
  try {
    const existingUser = await getDoc(userRef);
    if (!existingUser.exists()) {
      await setDoc(userRef, {
        uid,
        username,
        usernameLower,
        email: email.trim().slice(0, 160),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        username,
        usernameLower,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }

  if (!existingUsernameSnap.exists()) {
    try {
      await setDoc(doc(db, 'usernames', usernameLower), {
        uid,
        username,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `usernames/${usernameLower}`);
    }
  }

  try {
    await setDoc(doc(db, 'emailHashes', emailHash), {
      uid,
      username,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `emailHashes/${emailHash}`);
  }

  await seedPersonalSpace(uid, username);

  return {
    uid,
    username,
    usernameLower,
    email: email.trim(),
  };
}

export async function ensureUserHasSpace(profile: UserProfile): Promise<void> {
  const q = query(collection(db, 'spaces'), where('memberIds', 'array-contains', profile.uid));
  const snap = await getDocs(q);
  if (!snap.empty) return;

  await seedPersonalSpace(profile.uid, profile.username);
}

export async function sendMarketFriendInvite(
  currentUser: UserProfile,
  identifier: string
): Promise<string> {
  const trimmed = identifier.trim();
  if (!trimmed) {
    throw new Error('Digite o @usuário ou e-mail do seu amigo.');
  }

  let targetUid: string | null = null;
  let targetUsername: string | null = null;

  if (trimmed.includes('@') && trimmed.indexOf('@') > 0) {
    // Email lookup via opaque SHA-256 hash
    const hash = await hashEmail(trimmed);
    try {
      const snap = await getDoc(doc(db, 'emailHashes', hash));
      if (snap.exists()) {
        targetUid = String(snap.data().uid);
        targetUsername = String(snap.data().username);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `emailHashes/${hash}`);
    }
  } else {
    const usernameLower = normalizeUsername(trimmed).toLowerCase();
    if (!USERNAME_REGEX.test(usernameLower)) {
      throw new Error('Digite um @usuário válido ou um e-mail completo.');
    }
    try {
      const snap = await getDoc(doc(db, 'usernames', usernameLower));
      if (snap.exists()) {
        targetUid = String(snap.data().uid);
        targetUsername = String(snap.data().username);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `usernames/${usernameLower}`);
    }
  }

  if (!targetUid || !targetUsername) {
    throw new Error('Nenhum usuário encontrado com esse @usuário ou e-mail.');
  }

  if (targetUid === currentUser.uid) {
    throw new Error('Você não pode enviar convite para si mesmo.');
  }

  const fId = friendshipDocId(currentUser.uid, targetUid);
  const fRef = doc(db, 'friendships', fId);

  try {
    const existingSnap = await getDoc(fRef);
    if (existingSnap.exists()) {
      const st = existingSnap.data().status;
      if (st === 'accepted') {
        throw new Error(`@${targetUsername} já está nos seus Amigos de Mercado.`);
      }
      throw new Error(`Já existe um convite pendente com @${targetUsername}.`);
    }

    await setDoc(fRef, {
      participants: [currentUser.uid, targetUid].sort(),
      requesterId: currentUser.uid,
      requesterUsername: currentUser.username,
      recipientId: targetUid,
      recipientUsername: targetUsername,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return targetUsername;
  } catch (error) {
    if (error instanceof Error && !error.message.includes('permission')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `friendships/${fId}`);
  }
}

export async function acceptMarketFriendInvite(friendshipId: string): Promise<void> {
  const path = `friendships/${friendshipId}`;
  try {
    await updateDoc(doc(db, 'friendships', friendshipId), {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMarketFriendship(friendshipId: string): Promise<void> {
  const path = `friendships/${friendshipId}`;
  try {
    await deleteDoc(doc(db, 'friendships', friendshipId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createSharedSpace(
  currentUser: UserProfile,
  name: string
): Promise<string> {
  const cleanName = name.trim().slice(0, 60);
  if (!cleanName) throw new Error('Informe um nome para a lista compartilhada.');

  const spaceId = `space_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `spaces/${spaceId}`;

  try {
    await setDoc(doc(db, 'spaces', spaceId), {
      name: cleanName,
      ownerId: currentUser.uid,
      memberIds: [currentUser.uid],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const batch = writeBatch(db);
    batch.set(doc(db, 'spaces', spaceId, 'members', currentUser.uid), {
      uid: currentUser.uid,
      username: currentUser.username,
      role: 'owner',
      memberIds: [currentUser.uid],
      joinedAt: serverTimestamp(),
    });

    DEFAULT_CATEGORIES.forEach((cat) => {
      batch.set(doc(db, 'spaces', spaceId, 'categories', cat.id), {
        name: cat.name,
        icon: cat.icon,
        isCustom: false,
        memberIds: [currentUser.uid],
        createdAt: serverTimestamp(),
      });
    });

    await batch.commit();
    return spaceId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function toggleArchiveSharedSpace(
  spaceId: string,
  archived: boolean
): Promise<void> {
  const path = `spaces/${spaceId}`;
  try {
    await updateDoc(doc(db, 'spaces', spaceId), {
      archived,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSharedSpace(
  spaceId: string,
  currentUid: string
): Promise<void> {
  const path = `spaces/${spaceId}`;
  try {
    const subcollections = ['items', 'recipes', 'categories', 'members'] as const;
    const refsToDelete: DocumentReference[] = [];

    for (const sub of subcollections) {
      const snap = await getDocs(
        query(collection(db, 'spaces', spaceId, sub), where('memberIds', 'array-contains', currentUid))
      );
      snap.docs.forEach((d) => refsToDelete.push(d.ref));
    }

    // Delete subcollection documents in chunks under Firestore's 500-op batch limit
    for (let i = 0; i < refsToDelete.length; i += 450) {
      const batch = writeBatch(db);
      refsToDelete.slice(i, i + 450).forEach((ref) => batch.delete(ref));
      await batch.commit();
    }

    await deleteDoc(doc(db, 'spaces', spaceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

async function syncSpaceMemberIds(spaceId: string, memberIds: string[]) {
  const batch = writeBatch(db);
  const subcollections = ['members', 'categories', 'items', 'recipes'] as const;

  for (const sub of subcollections) {
    const snap = await getDocs(
      query(collection(db, 'spaces', spaceId, sub), where('memberIds', 'array-contains-any', memberIds))
    ).catch(async () => {
      // Fallback: current user is guaranteed in existing memberIds
      return null;
    });
    if (snap) {
      snap.docs.forEach((d) => {
        if (sub === 'items' || sub === 'recipes') {
          batch.update(d.ref, { memberIds, updatedAt: serverTimestamp() });
        } else {
          batch.update(d.ref, { memberIds });
        }
      });
    }
  }
  await batch.commit();
}

export async function addFriendToSpace(
  space: ShoppingSpace,
  currentUid: string,
  friendUid: string,
  friendUsername: string
): Promise<void> {
  if (space.memberIds.includes(friendUid)) return;
  if (space.memberIds.length >= 10) {
    throw new Error('Cada lista compartilhada comporta até 10 pessoas.');
  }

  const nextMemberIds = [...space.memberIds, friendUid];
  const path = `spaces/${space.id}`;

  try {
    // Query subcollections using currentUid before updating space memberIds
    const [membersSnap, catsSnap, itemsSnap, recipesSnap] = await Promise.all([
      getDocs(query(collection(db, 'spaces', space.id, 'members'), where('memberIds', 'array-contains', currentUid))),
      getDocs(query(collection(db, 'spaces', space.id, 'categories'), where('memberIds', 'array-contains', currentUid))),
      getDocs(query(collection(db, 'spaces', space.id, 'items'), where('memberIds', 'array-contains', currentUid))),
      getDocs(query(collection(db, 'spaces', space.id, 'recipes'), where('memberIds', 'array-contains', currentUid))),
    ]);

    await updateDoc(doc(db, 'spaces', space.id), {
      memberIds: nextMemberIds,
      updatedAt: serverTimestamp(),
    });

    const batch = writeBatch(db);
    batch.set(doc(db, 'spaces', space.id, 'members', friendUid), {
      uid: friendUid,
      username: friendUsername,
      role: 'member',
      memberIds: nextMemberIds,
      joinedAt: serverTimestamp(),
    });

    membersSnap.docs.forEach((d) => batch.update(d.ref, { memberIds: nextMemberIds }));
    catsSnap.docs.forEach((d) => batch.update(d.ref, { memberIds: nextMemberIds }));
    itemsSnap.docs.forEach((d) =>
      batch.update(d.ref, { memberIds: nextMemberIds, updatedAt: serverTimestamp() })
    );
    recipesSnap.docs.forEach((d) =>
      batch.update(d.ref, { memberIds: nextMemberIds, updatedAt: serverTimestamp() })
    );

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeMemberFromSpace(
  space: ShoppingSpace,
  currentUid: string,
  targetUid: string
): Promise<void> {
  if (targetUid === space.ownerId) {
    throw new Error('O criador da lista não pode ser removido.');
  }
  const nextMemberIds = space.memberIds.filter((id) => id !== targetUid);
  const path = `spaces/${space.id}`;

  try {
    const [membersSnap, catsSnap, itemsSnap, recipesSnap] = await Promise.all([
      getDocs(query(collection(db, 'spaces', space.id, 'members'), where('memberIds', 'array-contains', currentUid))),
      getDocs(query(collection(db, 'spaces', space.id, 'categories'), where('memberIds', 'array-contains', currentUid))),
      getDocs(query(collection(db, 'spaces', space.id, 'items'), where('memberIds', 'array-contains', currentUid))),
      getDocs(query(collection(db, 'spaces', space.id, 'recipes'), where('memberIds', 'array-contains', currentUid))),
    ]);

    const batch = writeBatch(db);
    membersSnap.docs.forEach((d) => {
      if (d.id === targetUid) {
        batch.delete(d.ref);
      } else {
        batch.update(d.ref, { memberIds: nextMemberIds });
      }
    });
    catsSnap.docs.forEach((d) => batch.update(d.ref, { memberIds: nextMemberIds }));
    itemsSnap.docs.forEach((d) =>
      batch.update(d.ref, { memberIds: nextMemberIds, updatedAt: serverTimestamp() })
    );
    recipesSnap.docs.forEach((d) =>
      batch.update(d.ref, { memberIds: nextMemberIds, updatedAt: serverTimestamp() })
    );
    await batch.commit();

    await updateDoc(doc(db, 'spaces', space.id), {
      memberIds: nextMemberIds,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addCategoryToSpace(
  space: ShoppingSpace,
  name: string,
  icon: CategoryIconKey
): Promise<string> {
  const catId = `cat_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
  const path = `spaces/${space.id}/categories/${catId}`;
  try {
    await setDoc(doc(db, 'spaces', space.id, 'categories', catId), {
      name: name.trim().slice(0, 40),
      icon,
      isCustom: true,
      memberIds: space.memberIds,
      createdAt: serverTimestamp(),
    });
    return catId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCategoryFromSpace(
  spaceId: string,
  categoryId: string
): Promise<void> {
  const path = `spaces/${spaceId}/categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'spaces', spaceId, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createItemInSpace(
  space: ShoppingSpace,
  currentUser: UserProfile,
  data: {
    name: string;
    shortDescription: string;
    store: string;
    categoryId: string;
    assignedToUid: string | null;
    assignedToUsername: string | null;
    sourceRecipeTitle?: string;
  }
): Promise<void> {
  const itemId = `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `spaces/${space.id}/items/${itemId}`;
  try {
    await setDoc(doc(db, 'spaces', space.id, 'items', itemId), {
      name: data.name.trim().slice(0, 80),
      shortDescription: data.shortDescription.trim().slice(0, 140),
      store: (data.store.trim() || 'Mercado').slice(0, 60),
      categoryId: data.categoryId.slice(0, 64),
      checked: false,
      checkedByUid: null,
      checkedByUsername: null,
      assignedToUid: data.assignedToUid,
      assignedToUsername: data.assignedToUsername,
      addedByUid: currentUser.uid,
      addedByUsername: currentUser.username,
      sourceRecipeTitle: (data.sourceRecipeTitle ?? '').slice(0, 80),
      memberIds: space.memberIds,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateItemDetailsInSpace(
  spaceId: string,
  itemId: string,
  data: {
    name: string;
    shortDescription: string;
    store: string;
    categoryId: string;
  }
): Promise<void> {
  const path = `spaces/${spaceId}/items/${itemId}`;
  try {
    await updateDoc(doc(db, 'spaces', spaceId, 'items', itemId), {
      name: data.name.trim().slice(0, 80),
      shortDescription: data.shortDescription.trim().slice(0, 140),
      store: (data.store.trim() || 'Mercado').slice(0, 60),
      categoryId: data.categoryId.slice(0, 64),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleItemCheckedInSpace(
  spaceId: string,
  itemId: string,
  nextChecked: boolean,
  currentUser: UserProfile
): Promise<void> {
  const path = `spaces/${spaceId}/items/${itemId}`;
  try {
    await updateDoc(doc(db, 'spaces', spaceId, 'items', itemId), {
      checked: nextChecked,
      checkedByUid: nextChecked ? currentUser.uid : null,
      checkedByUsername: nextChecked ? currentUser.username : null,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function assignItemInSpace(
  spaceId: string,
  itemId: string,
  assignedToUid: string | null,
  assignedToUsername: string | null
): Promise<void> {
  const path = `spaces/${spaceId}/items/${itemId}`;
  try {
    await updateDoc(doc(db, 'spaces', spaceId, 'items', itemId), {
      assignedToUid,
      assignedToUsername,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteItemFromSpace(spaceId: string, itemId: string): Promise<void> {
  const path = `spaces/${spaceId}/items/${itemId}`;
  try {
    await deleteDoc(doc(db, 'spaces', spaceId, 'items', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearCheckedItemsInSpace(
  spaceId: string,
  itemIds: string[]
): Promise<void> {
  if (itemIds.length === 0) return;
  const path = `spaces/${spaceId}/items`;
  try {
    const batch = writeBatch(db);
    itemIds.forEach((id) => {
      batch.delete(doc(db, 'spaces', spaceId, 'items', id));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveRecipeInSpace(
  space: ShoppingSpace,
  currentUser: UserProfile,
  data: {
    id?: string;
    title: string;
    notes: string;
    ingredients: RecipeIngredient[];
  }
): Promise<void> {
  const cleanTitle = data.title.trim().slice(0, 80);
  const cleanNotes = data.notes.trim().slice(0, 120);
  const cleanIngredients = data.ingredients.slice(0, 40);

  if (data.id) {
    const path = `spaces/${space.id}/recipes/${data.id}`;
    try {
      await updateDoc(doc(db, 'spaces', space.id, 'recipes', data.id), {
        title: cleanTitle,
        notes: cleanNotes,
        ingredients: cleanIngredients,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    const recipeId = `rec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const path = `spaces/${space.id}/recipes/${recipeId}`;
    try {
      await setDoc(doc(db, 'spaces', space.id, 'recipes', recipeId), {
        title: cleanTitle,
        notes: cleanNotes,
        ingredients: cleanIngredients,
        createdByUid: currentUser.uid,
        createdByUsername: currentUser.username,
        memberIds: space.memberIds,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
}

export async function updateRecipeIngredientsInSpace(
  spaceId: string,
  recipeId: string,
  ingredients: RecipeIngredient[]
): Promise<void> {
  const path = `spaces/${spaceId}/recipes/${recipeId}`;
  try {
    await updateDoc(doc(db, 'spaces', spaceId, 'recipes', recipeId), {
      ingredients: ingredients.slice(0, 40),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRecipeFromSpace(
  spaceId: string,
  recipeId: string
): Promise<void> {
  const path = `spaces/${spaceId}/recipes/${recipeId}`;
  try {
    await deleteDoc(doc(db, 'spaces', spaceId, 'recipes', recipeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export { syncSpaceMemberIds };
