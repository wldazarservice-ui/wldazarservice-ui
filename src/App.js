import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from "firebase/app";
import { 
  getFirestore, collection, onSnapshot, addDoc, doc, 
  updateDoc, setDoc, deleteDoc, getDoc, getDocs
} from "firebase/firestore";
import { 
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, signOut 
} from "firebase/auth";

// --- VOTRE CONFIGURATION FIREBASE PERSONNELLE ---
const firebaseConfig = {
    apiKey: "AIzaSyA2aEDgteabQOKBZCSGDiNpsMN22gS-C7g",
    authDomain: "agricontent-pro.firebaseapp.com",
    projectId: "agricontent-pro",
    storageBucket: "agricontent-pro.firebasestorage.app",
    messagingSenderId: "856434853022",
    appId: "1:856434853022:web:6447649cf778f80a0d278f"
};

// Initialisation de Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);


// --- BASE DE DONNÉES DES PRODUITS (Pour l'initialisation) ---
const initialProductDatabase = [
    // ... (la liste complète des produits reste ici)
    { id: 'shani_f1', name: 'SHANI F1', category: 'Semence', brand: 'SAKATA', type: 'Chou', keyPoints: ["Meilleure uniformité de production.", "Très ferme, forme semi-plat, goût sucré.", "Adaptée à un environnement chaud et humide.", "Résistante au Fusarium et Xanthomonas.", "Cycle de 70-75 jours."] },
    { id: 'marlo_f1', name: 'MARLO F1', category: 'Semence', brand: 'SAKATA', type: 'Chou', keyPoints: ["Chou rond mi-précoce.", "Chair tendre, excellent goût.", "Adapté au climat d'hivernage.", "Forte résistance au Fusarium.", "Cycle de 80-85 jours."] },
    { id: 'nozomi_f1', name: 'NOZOMI F1', category: 'Semence', brand: 'SAKATA', type: 'Chou', keyPoints: ["Cycle exceptionnellement court (55-60 jours).", "Parfaitement rond et de grande taille.", "Économise les coûts de production (engrais, pesticides, eau).", "Récolte concentrée dans le temps.", "Résiste au Fusarium et Xanthomonas."] },
    { id: 'amiral_f1', name: 'AMIRAL F1', category: 'Semence', brand: 'SAKATA', type: 'Tomate', keyPoints: ["Variété ovale de référence pour l'hivernage.", "Très haut rendement.", "Fruit très ferme, idéal pour transport et stockage.", "Tolérante au virus TYLC-V.", "Bonne tolérance aux bactéries (Ralstonia).", "Cycle de 75-90 jours."] },
    { id: 'emerald_f1', name: 'EMERALD F1', category: 'Semence', brand: 'SAKATA', type: 'Tomate', keyPoints: ["Variété ovale de référence pour la saison sèche.", "Très haut rendement.", "Fruit très ferme, excellente conservation.", "Tolérante au TYLC-V.", "Résiste bien aux nématodes."] },
    { id: 'lola_f1', name: 'LOLA F1', category: 'Semence', brand: 'SAKATA', type: 'Tomate', keyPoints: ["Variété ronde cultivable toute l'année.", "Très résistante au TYLC-V et à Ralstonia.", "Fruit de 120-150g, excellente fermeté.", "Très haut rendement."] },
    { id: 'sahara_f1', name: 'SAHARA F1', category: 'Semence', brand: 'SAKATA', type: 'Tomate', keyPoints: ["Nouaison exceptionnelle sous températures très élevées (+40°C).", "Tomate ovale courte (80-100g).", "Maturité très précoce.", "Excellente tenue au champ."] },
    { id: 'shalini_f1', name: 'SHALINI F1', category: 'Semence', brand: 'SAKATA', type: 'Concombre', keyPoints: ["Hybride super précoce.", "Fruit vert vif de 20-22 cm.", "Excellents rendements, cycle plus long que les standards.", "Cycle de 30-32 jours.", "Variété rustique."] },
    { id: 'niger_f1', name: 'NIGER F1', category: 'Semence', brand: 'SAKATA', type: 'Gombo', keyPoints: ["Gombo Hybride Court (type Clemson).", "Fruit côtelé, vert foncé.", "Plante très vigoureuse, longue saison de récolte.", "Haut rendement.", "Cycle de +/- 35 jours."] },
    { id: 'khady_f1', name: 'KHADY F1', category: 'Semence', brand: 'SAKATA', type: 'Gombo', keyPoints: ["Gombo Hybride Long.", "Fruit pentagonal, vert foncé, lisse.", "Tolérant au virus des nervures jaunes (BNYVV).", "Idéal pour la saison des pluies.", "Cycle de +/- 45 jours."] },
    { id: 'aral_f1', name: 'ARAL F1', category: 'Semence', brand: 'SAKATA', type: 'Courgette', keyPoints: ["Courgette hybride Blanche de référence.", "Rendement très élevé.", "Très rustique et flexible, s'adapte à tout type de sol.", "Résistante au virus ZYMV."] },
    { id: 'nimba_f1', name: 'NIMBA F1', category: 'Semence', brand: 'SAKATA', type: 'Courgette', keyPoints: ["Fruit vert foncé, cylindrique, très brillant.", "Plante vigoureuse et ouverte.", "Résistante au ZYMV.", "Très bonne conservation."] },
    { id: 'granate_f1', name: 'GRANATE F1', category: 'Semence', brand: 'SAKATA', type: 'Oignon', keyPoints: ["Oignon rouge Hybride à très haut rendement.", "Précoce avec excellente uniformité.", "Bonne conservation (2 mois).", "Période de semis large (Octobre à Janvier).", "Cycle de 120-150 jours."] },
    { id: 'greymax_f1', name: 'GREYMAX F1', category: 'Semence', brand: 'SAKATA', type: 'Pastèque', keyPoints: ["Hybride type Kaolak à haut rendement.", "Couleur Charleston Grey.", "Chair rouge vif sucrée.", "Croûte épaisse, idéale pour transport longue distance."] },
    { id: 'greytop_f1', name: 'GREY TOP F1', category: 'Semence', brand: 'SAKATA', type: 'Pastèque', keyPoints: ["Hybride type Kaolak.", "Croute gris-vert/vert-clair.", "Bonne tolérance aux brûlures par le soleil."] },
    { id: 'nativa_f1', name: 'NATIVA F1', category: 'Semence', brand: 'SAKATA', type: 'Carotte', keyPoints: ["Hybride cultivée toute l'année.", "Tubercule uniforme de 18cm, sans épaule verte.", "Adaptée à la saison des pluies.", "Bonne tolérance aux nématodes."] },
    { id: 'espartano_f1', name: 'ESPARTANO F1', category: 'Semence', brand: 'SAKATA', type: 'Poivron', keyPoints: ["Hybride vert puis jaune (type Yolo).", "Fruit ferme, carré, de 150-300g.", "Excellente conservation, paroi épaisse.", "Tolérant au Tobamo virus.", "Cycle de 45-50 jours."] },
    { id: 'hulk_f1', name: 'HULK F1', category: 'Semence', brand: 'SAKATA', type: 'Poivron', keyPoints: ["Hybride vert puis rouge (type bloc).", "Très gros fruit (+/- 300g).", "Spécifiquement pour plein champ en conditions tropicales.", "Haute résistance aux maladies.", "Bonne résistance aux bactéries."] },
    { id: 'romanov_f1', name: 'ROMANOV F1', category: 'Semence', brand: 'SAKATA', type: 'Aubergine', keyPoints: ["Rendement continu pendant 2 ans.", "Fruit violet foncé, peau fine.", "Variété rustique, cultivable toute l'année.", "Excellente conservation."] },
    { id: 'karma_f1', name: 'KARMA F1', category: 'Semence', brand: 'ASKO', type: 'Gombo', keyPoints: ["Gombo Hybride Court (type Clemson).", "Plantes très rustiques.", "Longue saison de récolte.", "Cycle de 1 mois (+/-)."] },
    { id: 'cali_f1', name: 'CALI F1', category: 'Semence', brand: 'ASKO', type: 'Concombre', keyPoints: ["Variété super précoce.", "Goût sucré, fruit de 22 cm.", "Production débute avant les variétés standards.", "Bonne conservation."] },
    { id: 'malek_f1', name: 'MALEK F1', category: 'Semence', brand: 'ASKO', type: 'Courgette', keyPoints: ["S'adapte à tous types de sols et climats.", "Rendement très élevé.", "Très rustique et flexible.", "Résistance au ZYMV."] },
    { id: 'saria_f1', name: 'SARIA F1', category: 'Semence', brand: 'ASKO', type: 'Tomate', keyPoints: ["Variété ovale idéale pour l'hivernage.", "Fruit de 100-110g, ferme et sucré.", "Tolérante au TYLC-V et à Ralstonia.", "Très résistante au transport et stockage."] },
    { id: 'gouada_f1', name: 'GOUADA F1', category: 'Semence', brand: 'ASKO', type: 'Tomate', keyPoints: ["Variété ovale idéale pour la saison sèche.", "Résiste bien aux nématodes.", "Très haut rendement.", "Tolérante au TYLC-V."] },
    { id: 'madina_f1', name: 'MADINA F1', category: 'Semence', brand: 'ASKO', type: 'Tomate', keyPoints: ["Tomate à maturité précoce.", "Cultivable toute l'année.", "Fruit de 120-140g, excellente fermeté.", "Grande capacité d'adaptation (TYLC-V, bactéries)."] },
    { id: 'andjei_f1', name: 'ANDJEÏ F1', category: 'Semence', brand: 'ASKO', type: 'Chou', keyPoints: ["Variété robuste, cultivable toute l'année.", "Très bons rendements.", "Ne craquèle pas à maturité.", "Résiste bien aux stress (hydriques, fertilisants)."] },
    { id: 'namaro_f1', name: 'NAMARO F1', category: 'Semence', brand: 'ASKO', type: 'Chou', keyPoints: ["Adaptée au semis d'hivernage.", "Excellent goût, chair tendre.", "Très résistante au Fusarium."] },
    { id: 'pegasus_15', name: 'PEGASUS 15', category: 'Matériel', brand: 'PULMIC', type: 'Pulvérisateur', keyPoints: ["Pulvérisateur à dos électrique.", "Batterie au Lithium : léger, puissance constante, longue autonomie (4-8h).", "Application bas volume (60-120L/ha).", "3 vitesses d'application, jusqu'à 5 bars."] },
    { id: 'ecolit', name: 'ECOLIT', category: 'Matériel', brand: 'PULMIC', type: 'Batterie', keyPoints: ["Batterie au lithium pour appareils UBV.", "Rechargeable, durée de vie de 5 ans.", "Autonomie de 10 heures.", "Plus léger que les batteries alcalines."] },
    { id: 'raptor_16', name: 'RAPTOR 16', category: 'Matériel', brand: 'PULMIC', type: 'Pulvérisateur', keyPoints: ["Pulvérisateur à dos manuel de 16L.", "Référence de qualité, très robuste et résistant.", "Fabriqué en Europe.", "Longue durée de vie."] },
    { id: 'prodas', name: 'PRODAS', category: 'Herbicide', brand: 'Dobytrade', type: 'Total', keyPoints: ["Glyphosate 360, le plus efficace du marché.", "Adjuvants pour absorption 3x supérieure.", "Systémique, détruit organes aériens et souterrains.", "Action sur gramminées, dicotylédones et cypéracées."] },
    { id: 'bada', name: 'BADA', category: 'Herbicide', brand: 'Dobytrade', type: 'Prélevée', keyPoints: ["Efficace contre graminées et dicotylédones annuelles.", "Agit comme un film protecteur.", "Efficace jusqu'à 60 jours.", "Sélectif de nombreuses cultures (coton, maïs, riz, maraîchage...)."] },
    { id: 'dokatt', name: 'DOKAT', category: 'Herbicide', brand: 'Dobytrade', type: 'Sélectif', keyPoints: ["Très efficace contre les dicotylédones en post-levée.", "Sélectif du maïs et du riz.", "Solution pour lutter contre le striga.", "Phytohormone (2,4-D)."] },
    { id: 'kapytal', name: 'KAPYTAL 375WS', category: 'Insecticide', brand: 'Dobytrade', type: 'Traitement de semence', keyPoints: ["Insecticide et fongicide systémique.", "Protège la semence et la plantule pendant 35 jours.", "Efficace contre piqueurs-suceurs et champignons.", "Utilisable sur toutes les cultures."] },
    { id: 'oxamax', name: 'OXAMAX 5G', category: 'Insecticide', brand: 'Dobytrade', type: 'Nématicide', keyPoints: ["Insecticide, acaricide et nématicide systémique.", "Élimine les ravageurs du sol (nématodes, termites).", "Efficace contre pucerons, mouches blanches, jassides, etc.", "Recommandé en pépinières."] },
    { id: 'magnum', name: 'MAGNUM 28EC', category: 'Insecticide', brand: 'Dobytrade', type: 'Contact', keyPoints: ["Large spectre avec effet choc rapide.", "Idéal pour stopper les infestations foudroyantes.", "Non-systémique, agit par contact et ingestion.", "Efficace contre chenilles, mouches mineuses, thrips, etc."] },
    { id: 'scoual', name: 'SCOUAL 104EC', category: 'Insecticide', brand: 'Dobytrade', type: 'Polyvalent', keyPoints: ["Binaire (Cyperméthrine + Acétamipride), polyvalent et systémique.", "Très efficace contre piqueurs-suceurs et chenilles.", "Applicable sur coton, maraîchage, arboriculture.", "Efficace contre Tuta absoluta, Spodoptera frugiperda, etc."] },
    { id: 'opral', name: 'OPRAL 150EC', category: 'Insecticide', brand: 'Dobytrade', type: 'Spécifique', keyPoints: ["Composé d'Indoxacarbe, nouvelle génération.", "Efficace contre un large spectre de lépidoptères (chenilles).", "Action ovicide et larvicicide.", "Faible toxicité sur les auxiliaires."] },
    { id: 'visio', name: 'VISIO 500EC', category: 'Insecticide', brand: 'Dobytrade', type: 'Acaricide', keyPoints: ["Insecticide et acaricide non-systémique.", "Agit par contact, ingestion et inhalation.", "Particulièrement efficace contre chenilles carpophages (Helicoverpa).", "Efficace contre les acariens (Araignée rouge)."] },
    { id: 'sicario', name: 'SICARIO 20EC', category: 'Insecticide', brand: 'Dobytrade', type: 'Acaricide', keyPoints: ["Insecticide acaricide non systémique.", "Agit par contact sur acariens et ingestion sur piqueurs-suceurs.", "Paralyse les ravageurs avant de les tuer.", "Très efficace contre araignée rouge, mouches mineuses, thrips."] },
    { id: 'cesaria_dry', name: 'CESARIA DRY 500WG', category: 'Insecticide', brand: 'Dobytrade', type: 'Spécifique', keyPoints: ["Produit de référence contre les jassides (Amrasca Biguttula).", "Action systémique et translaminaire.", "Excellente rémanence (15 jours).", "Doit être utilisé avec un produit complémentaire (ex: OPRAL)."] },
    { id: 'movento_total', name: 'MOVENTO TOTAL', category: 'Insecticide', brand: 'BAYER', type: 'Polyvalent', keyPoints: ["Systémique polyvalent à large spectre.", "Efficace contre chenilles et piqueurs-suceurs.", "Formulation O-TEC pour excellente adhésion et résistance au lessivage.", "Distribué par Dobytrade."] }
];


// --- COMPOSANTS UTILITAIRES ---
const LoadingSpinner = () => (
    <div className="flex justify-center items-center p-4">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-500"></div>
      <span className="ml-3 text-pink-500">Génération en cours...</span>
    </div>
  );
  
  const DBUploader = ({ onUploadComplete }) => {
    const [isUploading, setIsUploading] = useState(false);
  
    const uploadProducts = async () => {
      setIsUploading(true);
      console.log("Début du téléversement du catalogue...");
      try {
        for (const product of initialProductDatabase) {
          const docRef = doc(db, "products", product.id);
          await setDoc(docRef, product);
          console.log(`Produit ${product.name} ajouté.`);
        }
        alert("Catalogue de produits téléversé avec succès dans Firebase !");
        onUploadComplete();
      } catch (error) {
        console.error("Erreur lors du téléversement : ", error);
        alert("Une erreur est survenue lors du téléversement.");
      } finally {
        setIsUploading(false);
      }
    };
  
    return (
      <div className="p-4 bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 my-4 rounded-md">
        <h3 className="font-bold">Action requise : Initialiser la base de données</h3>
        <p>Cliquez sur le bouton ci-dessous pour téléverser le catalogue de produits dans votre base de données Firebase. Cette action n'est à faire qu'une seule fois.</p>
        <button
          onClick={uploadProducts}
          disabled={isUploading}
          className="mt-2 px-4 py-2 bg-yellow-500 text-white rounded hover:bg-yellow-600 disabled:bg-gray-400"
        >
          {isUploading ? "Téléversement en cours..." : "Téléverser le Catalogue"}
        </button>
      </div>
    );
  };

// --- COMPOSANT PRINCIPAL ---
const App = () => {
    const [user, setUser] = useState(null);
    const [userRole, setUserRole] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            if (firebaseUser) {
                setUser(firebaseUser);
                const roleDocRef = doc(db, 'roles', firebaseUser.uid);
                const roleDocSnap = await getDoc(roleDocRef);
                if (roleDocSnap.exists()) {
                    setUserRole(roleDocSnap.data().role.toLowerCase());
                } else {
                    setUserRole('redacteur');
                }
            } else {
                setUser(null);
                setUserRole(null);
            }
            setAuthLoading(false);
        });
        return () => unsubscribe();
    }, []);

    if (authLoading) {
        return <div className="min-h-screen flex items-center justify-center text-pink-500 font-bold">Chargement de l'application...</div>;
    }

    if (!user) {
        return <LoginScreen />;
    }

    return <AppScreen user={user} userRole={userRole} onLogout={() => signOut(auth)} />;
};

// --- ECRAN DE CONNEXION ---
const LoginScreen = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            if (isLogin) {
                await signInWithEmailAndPassword(auth, email, password);
            } else {
                const userCredential = await createUserWithEmailAndPassword(auth, email, password);
                await setDoc(doc(db, 'roles', userCredential.user.uid), { role: 'redacteur' });
            }
        } catch (err) {
            setError("L'email ou le mot de passe est incorrect.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-100 flex flex-col justify-center items-center p-4">
            <div className="w-full max-w-sm mx-auto bg-white rounded-2xl shadow-xl p-8">
                <h1 className="text-3xl font-bold text-gray-800 mb-2 text-center">AgriContent Pro</h1>
                <form onSubmit={handleSubmit} className="space-y-6 mt-6">
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" required className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500" />
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mot de passe" required className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500" />
                    {error && <p className="text-red-500 text-sm text-center">{error}</p>}
                    <button type="submit" disabled={loading} className="w-full px-6 py-3 text-lg font-semibold text-white bg-pink-500 rounded-lg hover:bg-pink-600 focus:outline-none focus:ring-4 focus:ring-pink-300 disabled:bg-gray-400">
                        {loading ? 'Chargement...' : (isLogin ? 'Se Connecter' : "S'inscrire")}
                    </button>
                </form>
                <button onClick={() => setIsLogin(!isLogin)} className="mt-4 text-sm text-center w-full text-pink-600 hover:underline">
                    {isLogin ? 'Pas de compte ? Créer un compte' : 'Déjà un compte ? Se connecter'}
                </button>
            </div>
        </div>
    );
};

// --- ECRAN PRINCIPAL DE L'APPLICATION ---
const AppScreen = ({ user, userRole, onLogout }) => {
  const [contents, setContents] = useState([]);
  const [productDatabase, setProductDatabase] = useState([]);
  const [view, setView] = useState('dashboard');
  const [editingContent, setEditingContent] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
  const [needsUpload, setNeedsUpload] = useState(false);
  const [showPerformanceModal, setShowPerformanceModal] = useState(null); // NOUVEAU

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "contents"), (snapshot) => {
      const contentsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setContents(contentsData.sort((a, b) => {
          const dateA = a.publishDate ? new Date(a.publishDate) : new Date(a.date);
          const dateB = b.publishDate ? new Date(b.publishDate) : new Date(b.date);
          return dateB - dateA;
      }));
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
      const checkAndFetchProducts = async () => {
        const productsCollection = collection(db, 'products');
        try {
            const snapshot = await getDocs(productsCollection);
            if (snapshot.empty && userRole === 'admin') {
              setNeedsUpload(true);
            } else {
              setNeedsUpload(false);
              const unsubscribeProducts = onSnapshot(productsCollection, (querySnapshot) => {
                const productsData = querySnapshot.docs.map(doc => doc.data());
                setProductDatabase(productsData);
              });
              return () => unsubscribeProducts();
            }
        } catch (error) {
            console.error("Erreur de vérification du catalogue:", error)
        }
      };
      checkAndFetchProducts();
  }, [userRole]);

  const navigate = (newView, contentToEdit = null) => {
    setView(newView);
    setEditingContent(contentToEdit);
  };

  const handleContentUpdate = async (newContent) => {
    if (newContent.id) {
        const docRef = doc(db, "contents", newContent.id);
        await setDoc(docRef, newContent, { merge: true });
    } else {
        await addDoc(collection(db, "contents"), newContent);
    }
    navigate('dashboard');
  };

  const handleValidation = async (id, status) => {
    const docRef = doc(db, "contents", id);
    await updateDoc(docRef, { status: status });
  };
  
  const handleDelete = async (id) => {
    await deleteDoc(doc(db, "contents", id));
    setShowDeleteConfirm(null);
  };
  
  // NOUVELLE FONCTION
  const handlePerformanceUpdate = async (contentId, performanceData) => {
    const docRef = doc(db, "contents", contentId);
    await updateDoc(docRef, { performance: performanceData });
    setShowPerformanceModal(null);
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <header className="bg-white shadow-sm sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex justify-between items-center">
            <div className="flex items-center space-x-6">
                 <h1 className="text-xl font-bold text-gray-800">AgriContent Pro</h1>
                 <nav className="hidden md:flex items-center space-x-4">
                    <button onClick={() => navigate('dashboard')} className={`pb-1 border-b-2 ${view === 'dashboard' ? 'text-pink-600 border-pink-600' : 'text-gray-500 border-transparent hover:text-pink-600'}`}>Contenus</button>
                    <button onClick={() => navigate('calendar')} className={`pb-1 border-b-2 ${view === 'calendar' ? 'text-pink-600 border-pink-600' : 'text-gray-500 border-transparent hover:text-pink-600'}`}>Calendrier</button>
                    <button onClick={() => navigate('performance')} className={`pb-1 border-b-2 ${view === 'performance' ? 'text-pink-600 border-pink-600' : 'text-gray-500 border-transparent hover:text-pink-600'}`}>Performance</button>
                    {userRole === 'admin' && <button onClick={() => navigate('products')} className={`pb-1 border-b-2 ${view === 'products' ? 'text-pink-600 border-pink-600' : 'text-gray-500 border-transparent hover:text-pink-600'}`}>Catalogue</button>}
                 </nav>
            </div>
          <div className="flex items-center">
            <span className="text-sm text-gray-600 mr-3 hidden sm:block">
              {user.email} <span className="font-semibold text-pink-500">({userRole})</span>
            </span>
            <button onClick={onLogout} className="text-sm font-medium text-gray-500 hover:text-pink-600">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {needsUpload && <DBUploader onUploadComplete={() => setNeedsUpload(false)} />}
        
        {view === 'dashboard' && <Dashboard user={user} userRole={userRole} contents={contents} navigate={navigate} onValidate={handleValidation} onDelete={setShowDeleteConfirm} />}
        {view === 'generator' && <ContentGenerator user={user} productDatabase={productDatabase} onContentSubmit={handleContentUpdate} existingContent={editingContent} onBack={() => navigate('dashboard')} />}
        {view === 'calendar' && <EditorialCalendar contents={contents} navigate={navigate} />}
        {view === 'performance' && <PerformanceDashboard contents={contents} onOpenModal={setShowPerformanceModal} />}
        {view === 'products' && userRole === 'admin' && <ProductDashboard productDatabase={productDatabase} onBack={() => navigate('dashboard')} />}
      </main>

      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-30 flex items-center justify-center">
            <div className="bg-white p-6 rounded-lg shadow-xl">
                <h3 className="text-lg font-bold">Confirmer la suppression</h3>
                <p className="my-4">Êtes-vous sûr de vouloir supprimer ce contenu définitivement ?</p>
                <div className="flex justify-end space-x-4">
                    <button onClick={() => setShowDeleteConfirm(null)} className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300">Annuler</button>
                    <button onClick={() => handleDelete(showDeleteConfirm)} className="px-4 py-2 rounded bg-red-500 text-white hover:bg-red-600">Supprimer</button>
                </div>
            </div>
        </div>
      )}
      
      {/* NOUVELLE MODALE */}
      {showPerformanceModal && (
          <PerformanceModal 
            content={showPerformanceModal} 
            onClose={() => setShowPerformanceModal(null)}
            onSave={handlePerformanceUpdate}
          />
      )}
    </div>
  );
};

// --- TABLEAU DE BORD PRINCIPAL ---
const Dashboard = ({ user, userRole, contents, navigate, onValidate, onDelete }) => {
    const contentsToDisplay = useMemo(() => userRole === 'admin' ? contents : contents.filter(c => c.authorId === user.uid), [user, userRole, contents]);
    
    const copyToClipboard = (text) => {
      const el = document.createElement('textarea');
      el.value = text.replace(/(\*\*|`|✅)/g, "").trim();
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      alert('Contenu copié !');
    };

    const emptyMessage = userRole === 'admin' ? "Aucun contenu n'a été soumis." : "Vous n'avez pas encore créé de contenu.";

    return (
      <>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-3xl font-bold text-gray-900">Tableau de Bord des Contenus</h2>
          {(userRole === 'redacteur' || userRole === 'admin') && (
            <button onClick={() => navigate('generator')} className="px-5 py-2.5 text-base font-medium text-white bg-pink-500 rounded-lg hover:bg-pink-600 focus:outline-none focus:ring-4 focus:ring-pink-300 transition-transform transform hover:scale-105 shadow-lg">
              + Nouveau Contenu
            </button>
          )}
        </div>
        
        <div className="space-y-4">
            {contentsToDisplay.length > 0 ? contentsToDisplay.map(content => (
              <ContentCard key={content.id} content={content} userRole={userRole} onValidate={onValidate} onCopy={copyToClipboard} onEdit={() => navigate('generator', content)} onDelete={onDelete} />
            )) : <p className="text-center text-gray-500 py-10">{emptyMessage}</p>}
        </div>
      </>
    );
};

// --- CARTE DE CONTENU ---
const ContentCard = ({ content, userRole, onValidate, onCopy, onEdit, onDelete }) => {
    const statusInfo = {
        pending: { text: 'En attente', bg: 'bg-yellow-100', text_color: 'text-yellow-800' },
        approved: { text: 'Validé', bg: 'bg-green-100', text_color: 'text-green-800' },
        rejected: { text: 'Rejeté', bg: 'bg-red-100', text_color: 'text-red-800' },
    };
    const currentStatus = statusInfo[content.status] || statusInfo.pending;

    const formattedCreationDate = new Date(content.date).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const formattedPublishDate = content.publishDate ? new Date(content.publishDate).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : null;

    return (
        <div className="bg-white rounded-lg shadow-md overflow-hidden transition-shadow hover:shadow-xl">
            <div className="p-5">
                <div className="flex justify-between items-start">
                    <div>
                        <h3 className="text-xl font-bold text-gray-800">{content.title}</h3>
                        <p className="text-sm text-gray-500">Créé par: {content.authorEmail} | Le {formattedCreationDate}</p>
                        {formattedPublishDate && <p className="text-sm font-semibold text-pink-600">Publication prévue le : {formattedPublishDate}</p>}
                    </div>
                    <span className={`px-3 py-1 text-sm font-semibold rounded-full ${currentStatus.bg} ${currentStatus.text_color}`}>
                        {currentStatus.text}
                    </span>
                </div>
                <div className="prose max-w-none mt-4 text-gray-700" dangerouslySetInnerHTML={{ __html: content.text.replace(/\n/g, '<br/>') }} />
                
                <div className="mt-6 pt-4 border-t border-gray-200 flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                        {userRole === 'admin' && content.status === 'pending' && (
                            <>
                                <button onClick={() => onValidate(content.id, 'approved')} className="px-4 py-2 text-sm font-medium text-white bg-green-500 rounded-md hover:bg-green-600">Valider</button>
                                <button onClick={() => onValidate(content.id, 'rejected')} className="px-4 py-2 text-sm font-medium text-white bg-red-500 rounded-md hover:bg-red-600">Rejeter</button>
                            </>
                        )}
                        {content.status === 'approved' && (
                           <button onClick={() => onCopy(content.text)} className="px-4 py-2 text-sm font-medium text-white bg-blue-500 rounded-md hover:bg-blue-600">Copier</button>
                        )}
                         {(userRole === 'admin' || (userRole === 'redacteur' && content.status !== 'approved')) && (
                           <button onClick={onEdit} className="px-4 py-2 text-sm font-medium text-white bg-gray-500 rounded-md hover:bg-gray-600">Modifier</button>
                        )}
                    </div>
                     {userRole === 'admin' && <button onClick={() => onDelete(content.id)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-100 rounded-full">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v6a1 1 0 11-2 0V8z" clipRule="evenodd" />
                        </svg>
                     </button>}
                </div>
            </div>
        </div>
    );
};

// --- GÉNÉRATEUR DE CONTENU ---
const ContentGenerator = ({ user, onContentSubmit, existingContent, onBack, productDatabase }) => {
    const [selectedProducts, setSelectedProducts] = useState(existingContent ? existingContent.products : []);
    const [brief, setBrief] = useState(existingContent ? existingContent.brief : '');
    const [publishDate, setPublishDate] = useState(existingContent?.publishDate ? existingContent.publishDate.split('T')[0] : '');
    const [generatedText, setGeneratedText] = useState(existingContent ? existingContent.text : '');
    const [isLoading, setIsLoading] = useState(false);

    const handleProductToggle = (product) => {
        setSelectedProducts(prev => 
            prev.find(p => p.id === product.id) 
            ? prev.filter(p => p.id !== product.id)
            : [...prev, product]
        );
    };

    const generateContent = async () => {
        if (selectedProducts.length === 0) {
            alert("Veuillez sélectionner au moins un produit.");
            return;
        }
        setIsLoading(true);
        setGeneratedText('');

        const productDetails = selectedProducts.map(p => `Produit: ${p.name} (${p.type}, ${p.category}). Points clés: ${p.keyPoints.join(', ')}`).join('\n');
        
        const systemPrompt = `Tu es un expert en communication pour Dobytrade, une entreprise leader des intrants agricoles en Afrique de l'Ouest. Ta mission est de rédiger un post prêt à l'emploi pour les réseaux sociaux (Facebook, LinkedIn) destiné aux agriculteurs. Le ton doit être professionnel, encourageant et mettre en avant les bénéfices concrets. Rédige le post directement, sans aucune introduction ou méta-commentaire. Le post doit inclure : 1. Un titre percutant avec des emojis pertinents. 2. Un corps de texte fluide qui explique les avantages des produits sélectionnés. Synthétise les points forts en paragraphes thématiques (Productivité, Résistance, Qualité, etc.) et reformule-les en bénéfices clairs pour l'agriculteur. 3. Un "Conseil Pro Dobytrade" qui donne une astuce pertinente. 4. Une conclusion qui incite à l'action (ex: "Rapprochez-vous de votre distributeur..."). 5. Des hashtags pertinents. IMPORTANT: N'utilise AUCUN caractère de mise en forme markdown comme les astérisques (**) pour le gras ou les dièses (###) pour les titres. Le texte doit être "clean".`;

        const userQuery = `Génère un post basé sur les produits suivants:\n${productDetails}\n\nInstructions complémentaires du rédacteur: ${brief}`;
        
        const apiKey = process.env.REACT_APP_GEMINI_API_KEY; 
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${apiKey}`;

        try {
          const response = await fetch(apiUrl, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                  contents: [{ parts: [{ text: userQuery }] }],
                  systemInstruction: {
                      parts: [{ text: systemPrompt }]
                  },
              })
          });

          if (!response.ok) {
            const errorBody = await response.json();
            console.error("API Error Body:", errorBody);
            throw new Error(`API error: ${response.status} ${response.statusText}`);
          }

          const result = await response.json();
          const text = result.candidates?.[0]?.content?.parts?.[0]?.text || "Désolé, une erreur est survenue lors de la génération.";
          setGeneratedText(text);

        } catch (error) {
            console.error("Error calling Gemini API:", error);
            setGeneratedText(`Erreur de connexion à l'IA: ${error.message}. Veuillez vérifier la console pour plus de détails.`);
        } finally {
            setIsLoading(false);
        }
    };


    const handleSubmit = (e) => {
        e.preventDefault();
        const contentData = {
            title: `Contenu pour ${selectedProducts.map(p => p.name).join(' & ')}`,
            authorEmail: user.email,
            authorId: user.uid,
            date: new Date().toISOString(),
            status: 'pending',
            products: selectedProducts.map(({id, name}) => ({id, name})), 
            brief: brief,
            text: generatedText,
            publishDate: publishDate ? new Date(publishDate).toISOString() : null,
            performance: existingContent?.performance || { likes: 0, shares: 0, comments: 0 } // Conserver les anciennes perfs
        };
        if(existingContent?.id) {
            contentData.id = existingContent.id;
        }
        onContentSubmit(contentData);
    };

    const categories = [...new Set(productDatabase.map(p => p.category))].sort();

    return (
        <div>
            <button onClick={onBack} className="mb-6 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300">
                &larr; Retour au Tableau de Bord
            </button>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-lg shadow">
                    <h2 className="text-2xl font-bold mb-4">1. Sélection des Produits</h2>
                    <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
                        {productDatabase.length === 0 ? <p>Le catalogue est vide. L'administrateur doit le téléverser.</p> : categories.map(category => (
                            <div key={category}>
                                <h3 className="font-semibold text-lg text-pink-600 mb-2 sticky top-0 bg-white py-1">{category}</h3>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                    {productDatabase.filter(p => p.category === category).map(product => (
                                        <button
                                            type="button"
                                            key={product.id}
                                            onClick={() => handleProductToggle(product)}
                                            className={`p-2 text-sm text-left rounded-md border-2 transition-all ${selectedProducts.find(p => p.id === product.id) ? 'bg-pink-500 border-pink-500 text-white shadow-lg' : 'bg-gray-100 border-gray-200 hover:border-pink-300'}`}
                                        >
                                            {product.name}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>

                    <h2 className="text-2xl font-bold mt-6 mb-4">2. Instructions</h2>
                    <div className="space-y-4">
                        <textarea
                            value={brief}
                            onChange={(e) => setBrief(e.target.value)}
                            placeholder="Briefing optionnel (Ex: Mettre l'accent sur la saison des pluies, post pour le Mali...)"
                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-pink-500 transition"
                            rows="3"
                        ></textarea>
                        <div>
                            <label htmlFor="publishDate" className="block text-sm font-medium text-gray-700 mb-1">Date de publication (optionnel)</label>
                            <input
                                type="date"
                                id="publishDate"
                                value={publishDate}
                                onChange={(e) => setPublishDate(e.target.value)}
                                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500"
                            />
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={generateContent}
                        disabled={isLoading}
                        className="w-full mt-6 py-3 text-lg font-semibold text-white bg-pink-500 rounded-lg hover:bg-pink-600 focus:outline-none focus:ring-4 focus:ring-pink-300 disabled:bg-gray-400"
                    >
                        {isLoading ? 'Génération...' : 'Générer le Contenu'}
                    </button>
                </div>

                <div className="bg-white p-6 rounded-lg shadow">
                    <h2 className="text-2xl font-bold mb-4">3. Résultat</h2>
                    {isLoading && <LoadingSpinner />}
                    <div 
                        className="prose max-w-none prose-p:my-2 prose-headings:my-3 prose-ul:my-2 h-[28rem] overflow-y-auto border border-gray-200 rounded-lg p-4"
                        dangerouslySetInnerHTML={{ __html: generatedText.replace(/\n/g, '<br/>') }}
                    />
                    <button type="submit" disabled={!generatedText || isLoading} className="w-full mt-6 py-3 text-lg font-semibold text-white bg-green-500 rounded-lg hover:bg-green-600 focus:outline-none focus:ring-4 focus:ring-green-300 disabled:bg-gray-400">
                        {existingContent ? 'Mettre à jour le contenu' : 'Soumettre pour Validation'}
                    </button>
                </div>
            </form>
        </div>
    );
};

// --- TABLEAU DES PRODUITS ---
const ProductDashboard = ({ productDatabase, onBack }) => {
    const categories = [...new Set(productDatabase.map(p => p.category))].sort();

    return (
        <div>
             <button onClick={onBack} className="mb-6 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300">
                &larr; Retour au Tableau de Bord
            </button>
            <h2 className="text-3xl font-bold text-gray-900 mb-6">Catalogue des Produits</h2>

            {productDatabase.length === 0 ? <p className="text-center text-gray-500 py-10">Le catalogue est vide. L'administrateur doit le téléverser depuis le tableau de bord principal.</p> :
             <div className="space-y-6">
                {categories.map(category => (
                    <div key={category}>
                        <h3 className="text-2xl font-bold text-pink-600 mb-3">{category}</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {productDatabase.filter(p => p.category === category).map(product => (
                                <div key={product.id} className="bg-white p-4 rounded-lg shadow-md">
                                    <h4 className="font-bold text-lg">{product.name} <span className="text-sm font-normal text-gray-500">({product.brand})</span></h4>
                                    <p className="text-sm text-gray-600 mb-2">{product.type}</p>
                                    <ul className="list-disc list-inside text-sm space-y-1">
                                        {product.keyPoints.map((point, index) => <li key={index}>{point}</li>)}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
            }
        </div>
    );
};


// --- COMPOSANT : CALENDRIER ÉDITORIAL ---
const EditorialCalendar = ({ contents, navigate }) => {
    const [currentDate, setCurrentDate] = useState(new Date());

    const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const startDate = new Date(startOfMonth);
    startDate.setDate(startDate.getDate() - (startDate.getDay() === 0 ? 6 : startDate.getDay() - 1)); // Adjust to start week on Monday

    const days = [];
    let day = new Date(startDate);
    
    for (let i = 0; i < 42; i++) {
        days.push(new Date(day));
        day.setDate(day.getDate() + 1);
    }
    
    const goToPreviousMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    };

    const goToNextMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    };

    const isSameDay = (dateA, dateB) => {
        return dateA.getFullYear() === dateB.getFullYear() &&
               dateA.getMonth() === dateB.getMonth() &&
               dateA.getDate() === dateB.getDate();
    };

    const statusInfo = {
        pending: { text: 'En attente', bg: 'bg-yellow-100', text_color: 'text-yellow-800', border: 'border-yellow-500' },
        approved: { text: 'Validé', bg: 'bg-green-100', text_color: 'text-green-800', border: 'border-green-500' },
        rejected: { text: 'Rejeté', bg: 'bg-red-100', text_color: 'text-red-800', border: 'border-red-500' },
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-3xl font-bold text-gray-900">Calendrier Éditorial</h2>
                <div className="flex items-center space-x-2">
                    <button onClick={goToPreviousMonth} className="p-2 rounded-full bg-gray-200 hover:bg-gray-300 transition-colors">
                        <svg className="h-5 w-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                    </button>
                    <h3 className="text-xl font-semibold w-48 text-center capitalize">
                        {currentDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
                    </h3>
                    <button onClick={goToNextMonth} className="p-2 rounded-full bg-gray-200 hover:bg-gray-300 transition-colors">
                        <svg className="h-5 w-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-lg shadow overflow-hidden">
                <div className="grid grid-cols-7 text-center font-bold text-gray-600 border-b">
                    {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map(dayName => (
                        <div key={dayName} className="py-3">{dayName}</div>
                    ))}
                </div>
                <div className="grid grid-cols-7 h-[70vh]">
                    {days.map((d, index) => {
                        const isCurrentMonth = d.getMonth() === currentDate.getMonth();
                        const contentsForDay = contents.filter(c => c.publishDate && isSameDay(new Date(c.publishDate), d));

                        return (
                            <div key={index} className={`border-r border-b p-2 flex flex-col ${isCurrentMonth ? 'bg-white' : 'bg-gray-50'} ${!isCurrentMonth && 'text-gray-400'} transition-colors duration-300 overflow-y-auto`}>
                                <span className="font-bold">{d.getDate()}</span>
                                <div className="mt-1 space-y-1 flex-grow">
                                    {contentsForDay.map(content => {
                                        const currentStatus = statusInfo[content.status] || statusInfo.pending;
                                        return (
                                            <div 
                                                key={content.id} 
                                                onClick={() => navigate('generator', content)}
                                                className={`p-1.5 rounded-md text-xs cursor-pointer hover:shadow-md transition-shadow border-l-4 ${currentStatus.bg} ${currentStatus.text_color} ${currentStatus.border}`}
                                            >
                                                <p className="font-semibold truncate">{content.title}</p>
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>
    );
};


// --- COMPOSANT : TABLEAU DE PERFORMANCE ---
const PerformanceDashboard = ({ contents, onOpenModal }) => {
    const approvedContents = useMemo(() => 
        contents.filter(c => c.status === 'approved').sort((a,b) => new Date(b.date) - new Date(a.date)),
    [contents]);

    const totalLikes = useMemo(() => approvedContents.reduce((acc, curr) => acc + (curr.performance?.likes || 0), 0), [approvedContents]);
    const totalShares = useMemo(() => approvedContents.reduce((acc, curr) => acc + (curr.performance?.shares || 0), 0), [approvedContents]);
    const totalComments = useMemo(() => approvedContents.reduce((acc, curr) => acc + (curr.performance?.comments || 0), 0), [approvedContents]);

    return (
        <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-6">Tableau de Performance</h2>
            
            {/* --- Cartes de résumé --- */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-white p-6 rounded-lg shadow text-center">
                    <h3 className="text-4xl font-bold text-pink-500">{totalLikes}</h3>
                    <p className="text-gray-600 mt-1">Total J'aime</p>
                </div>
                <div className="bg-white p-6 rounded-lg shadow text-center">
                    <h3 className="text-4xl font-bold text-pink-500">{totalShares}</h3>
                    <p className="text-gray-600 mt-1">Total Partages</p>
                </div>
                <div className="bg-white p-6 rounded-lg shadow text-center">
                    <h3 className="text-4xl font-bold text-pink-500">{totalComments}</h3>
                    <p className="text-gray-600 mt-1">Total Commentaires</p>
                </div>
            </div>

            {/* --- Tableau des contenus --- */}
            <div className="bg-white rounded-lg shadow overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Titre du Contenu</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">J'aime</th>
                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Partages</th>
                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Comm.</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"></th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {approvedContents.map(content => (
                            <tr key={content.id}>
                                <td className="px-6 py-4 whitespace-nowrap"><div className="text-sm font-medium text-gray-900 truncate w-80">{content.title}</div></td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(content.date).toLocaleDateString('fr-FR')}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800 text-center font-bold">{content.performance?.likes || 0}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800 text-center font-bold">{content.performance?.shares || 0}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800 text-center font-bold">{content.performance?.comments || 0}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                    <button onClick={() => onOpenModal(content)} className="text-pink-600 hover:text-pink-900">
                                        Mettre à jour
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                 {approvedContents.length === 0 && <p className="text-center text-gray-500 py-10">Aucun contenu validé pour le moment.</p>}
            </div>
        </div>
    );
};

// --- COMPOSANT : MODALE DE PERFORMANCE ---
const PerformanceModal = ({ content, onClose, onSave }) => {
    const [likes, setLikes] = useState(content.performance?.likes || 0);
    const [shares, setShares] = useState(content.performance?.shares || 0);
    const [comments, setComments] = useState(content.performance?.comments || 0);

    const handleSave = () => {
        onSave(content.id, {
            likes: Number(likes),
            shares: Number(shares),
            comments: Number(comments)
        });
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-30 flex items-center justify-center">
            <div className="bg-white p-8 rounded-lg shadow-xl w-full max-w-md">
                <h3 className="text-2xl font-bold mb-2">Mettre à jour les performances</h3>
                <p className="text-gray-600 mb-6 truncate">Pour : <span className="font-semibold">{content.title}</span></p>
                
                <div className="space-y-4">
                    <div>
                        <label htmlFor="likes" className="block text-sm font-medium text-gray-700">J'aime</label>
                        <input 
                            type="number" 
                            id="likes"
                            value={likes}
                            onChange={e => setLikes(e.target.value)}
                            className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
                        />
                    </div>
                     <div>
                        <label htmlFor="shares" className="block text-sm font-medium text-gray-700">Partages</label>
                        <input 
                            type="number" 
                            id="shares"
                            value={shares}
                            onChange={e => setShares(e.target.value)}
                            className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
                        />
                    </div>
                     <div>
                        <label htmlFor="comments" className="block text-sm font-medium text-gray-700">Commentaires</label>
                        <input 
                            type="number" 
                            id="comments"
                            value={comments}
                            onChange={e => setComments(e.target.value)}
                            className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
                        />
                    </div>
                </div>

                <div className="flex justify-end space-x-4 mt-8">
                    <button onClick={onClose} className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300 font-semibold">Annuler</button>
                    <button onClick={handleSave} className="px-4 py-2 rounded bg-pink-500 text-white hover:bg-pink-600 font-semibold">Enregistrer</button>
                </div>
            </div>
        </div>
    );
};

export default App;