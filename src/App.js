import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from "firebase/app";
import { 
  getFirestore, collection, onSnapshot, addDoc, doc, 
  updateDoc, setDoc, deleteDoc, getDoc
} from "firebase/firestore";
import { 
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, signOut 
} from "firebase/auth";

// --- CONFIGURATION FIREBASE ---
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


// --- COMPOSANTS UTILITAIRES ---
const LoadingSpinner = () => (
    <div className="flex justify-center items-center p-4">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-500"></div>
      <span className="ml-3 text-pink-500">Génération en cours...</span>
    </div>
);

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
                setUserRole(roleDocSnap.exists() ? roleDocSnap.data().role.toLowerCase() : 'user');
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
                await setDoc(doc(db, 'roles', userCredential.user.uid), { role: 'admin' });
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
                <h1 className="text-3xl font-bold text-gray-800 mb-2 text-center">The Content Pilot</h1>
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
  const [showPerformanceModal, setShowPerformanceModal] = useState(null);

  useEffect(() => {
    const unsubscribeContents = onSnapshot(collection(db, "contents"), (snapshot) => {
      const contentsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setContents(contentsData.sort((a, b) => new Date(b.date) - new Date(a.date)));
    });
    
    const unsubscribeProducts = onSnapshot(collection(db, "products"), (snapshot) => {
      const productsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setProductDatabase(productsData);
    });

    return () => {
      unsubscribeContents();
      unsubscribeProducts();
    };
  }, []);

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
  
  const handleDeleteContent = async (id) => {
    await deleteDoc(doc(db, "contents", id));
    setShowDeleteConfirm(null);
  };
  
  const handlePerformanceUpdate = async (contentId, performanceData) => {
    const docRef = doc(db, "contents", contentId);
    await updateDoc(docRef, { performance: performanceData });
    setShowPerformanceModal(null);
  };

  const handleAddProduct = async (productData) => {
    const newId = productData.name.toLowerCase().replace(/\s+/g, '_').replace(/[^\w-]+/g, '') + `_${Date.now()}`;
    const docRef = doc(db, "products", newId);
    await setDoc(docRef, { ...productData, id: newId });
  };
  
  const handleUpdateProduct = async (productId, productData) => {
    const docRef = doc(db, "products", productId);
    await updateDoc(docRef, productData);
  };

  const handleDeleteProduct = async (productId) => {
    if (window.confirm("Êtes-vous sûr de vouloir supprimer ce produit ? Cette action est irréversible.")) {
      await deleteDoc(doc(db, "products", productId));
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <header className="bg-white shadow-sm sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex justify-between items-center">
            <div className="flex items-center space-x-6">
                 <h1 className="text-xl font-bold text-gray-800">The Content Pilot</h1>
                 <nav className="hidden md:flex items-center space-x-4">
                    <button onClick={() => navigate('dashboard')} className={`pb-1 border-b-2 ${view === 'dashboard' ? 'text-pink-600 border-pink-600' : 'text-gray-500 border-transparent hover:text-pink-600'}`}>Contenus</button>
                    <button onClick={() => navigate('calendar')} className={`pb-1 border-b-2 ${view === 'calendar' ? 'text-pink-600 border-pink-600' : 'text-gray-500 border-transparent hover:text-pink-600'}`}>Calendrier</button>
                    <button onClick={() => navigate('performance')} className={`pb-1 border-b-2 ${view === 'performance' ? 'text-pink-600 border-pink-600' : 'text-gray-500 border-transparent hover:text-pink-600'}`}>Performance</button>
                    {userRole === 'admin' && <button onClick={() => navigate('products')} className={`pb-1 border-b-2 ${view === 'products' ? 'text-pink-600 border-pink-600' : 'text-gray-500 border-transparent hover:text-pink-600'}`}>Catalogue</button>}
                 </nav>
            </div>
          <div className="flex items-center">
            <span className="text-sm text-gray-600 mr-3 hidden sm:block">
              {user.email} {userRole === 'admin' && <span className="font-semibold text-pink-500">(admin)</span>}
            </span>
            <button onClick={onLogout} className="text-sm font-medium text-gray-500 hover:text-pink-600">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {view === 'dashboard' && <Dashboard user={user} userRole={userRole} contents={contents} navigate={navigate} onDelete={setShowDeleteConfirm} />}
        {view === 'generator' && <ContentGenerator user={user} productDatabase={productDatabase} onContentSubmit={handleContentUpdate} existingContent={editingContent} onBack={() => navigate('dashboard')} />}
        {view === 'calendar' && <EditorialCalendar contents={contents} navigate={navigate} />}
        {view === 'performance' && <PerformanceDashboard contents={contents} onOpenModal={setShowPerformanceModal} />}
        {view === 'products' && userRole === 'admin' && <ProductDashboard 
            productDatabase={productDatabase} 
            onAdd={handleAddProduct}
            onUpdate={handleUpdateProduct}
            onDelete={handleDeleteProduct}
        />}
      </main>

      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-30 flex items-center justify-center">
            <div className="bg-white p-6 rounded-lg shadow-xl"><h3 className="text-lg font-bold">Confirmer la suppression</h3><p className="my-4">Êtes-vous sûr de vouloir supprimer ceci définitivement ?</p><div className="flex justify-end space-x-4"><button onClick={() => setShowDeleteConfirm(null)} className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300">Annuler</button><button onClick={() => handleDeleteContent(showDeleteConfirm)} className="px-4 py-2 rounded bg-red-500 text-white hover:bg-red-600">Supprimer</button></div></div>
        </div>
      )}
      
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
const Dashboard = ({ user, userRole, contents, navigate, onDelete }) => {
    const copyToClipboard = (text) => {
      const el = document.createElement('textarea');
      el.value = text.replace(/(\*\*|`|✅)/g, "").trim();
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      alert('Contenu copié !');
    };

    return (
      <>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-3xl font-bold text-gray-900">Tableau de Bord des Contenus</h2>
          <button onClick={() => navigate('generator')} className="px-5 py-2.5 text-base font-medium text-white bg-pink-500 rounded-lg hover:bg-pink-600 focus:outline-none focus:ring-4 focus:ring-pink-300 transition-transform transform hover:scale-105 shadow-lg">
              + Nouveau Contenu
          </button>
        </div>
        
        <div className="space-y-4">
            {contents.length > 0 ? contents.map(content => (
              <ContentCard key={content.id} content={content} user={user} userRole={userRole} onCopy={copyToClipboard} onEdit={() => navigate('generator', content)} onDelete={onDelete} />
            )) : <p className="text-center text-gray-500 py-10">Aucun contenu n'a encore été créé. Cliquez sur "+ Nouveau Contenu" pour commencer !</p>}
        </div>
      </>
    );
};

// --- CARTE DE CONTENU (Simplifiée) ---
const ContentCard = ({ content, user, userRole, onCopy, onEdit, onDelete }) => {
    const formattedCreationDate = new Date(content.date).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const formattedPublishDate = content.publishDate ? new Date(content.publishDate).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : null;

    const canManage = userRole === 'admin' || content.authorId === user.uid;

    return (
        <div className="bg-white rounded-lg shadow-md overflow-hidden transition-shadow hover:shadow-xl">
            <div className="p-5">
                <div className="flex justify-between items-start">
                    <div>
                        <h3 className="text-xl font-bold text-gray-800">{content.title}</h3>
                        <p className="text-sm text-gray-500">Créé par: {content.authorEmail} | Le {formattedCreationDate}</p>
                        {formattedPublishDate && <p className="text-sm font-semibold text-pink-600">Publication prévue le : {formattedPublishDate}</p>}
                    </div>
                </div>
                <div className="prose max-w-none mt-4 text-gray-700" dangerouslySetInnerHTML={{ __html: content.text.replace(/\n/g, '<br/>') }} />
                
                <div className="mt-6 pt-4 border-t border-gray-200 flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                        <button onClick={() => onCopy(content.text)} className="px-4 py-2 text-sm font-medium text-white bg-blue-500 rounded-md hover:bg-blue-600">Copier</button>
                        {canManage && (
                           <>
                             <button onClick={onEdit} className="px-4 py-2 text-sm font-medium text-white bg-gray-500 rounded-md hover:bg-gray-600">Modifier</button>
                             <button onClick={() => onDelete(content.id)} className="px-4 py-2 text-sm font-medium text-white bg-red-500 rounded-md hover:bg-red-600">Supprimer</button>
                           </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- GÉNÉRATEUR DE CONTENU (Simplifié) ---
const ContentGenerator = ({ user, onContentSubmit, existingContent, onBack, productDatabase }) => {
    const [selectedProducts, setSelectedProducts] = useState(existingContent?.products || []);
    const [brief, setBrief] = useState(existingContent?.brief || '');
    const [publishDate, setPublishDate] = useState(existingContent?.publishDate ? existingContent.publishDate.split('T')[0] : '');
    const [generatedText, setGeneratedText] = useState(existingContent?.text || '');
    const [isLoading, setIsLoading] = useState(false);

    const handleProductToggle = (product) => { setSelectedProducts(prev => prev.find(p => p.id === product.id) ? prev.filter(p => p.id !== product.id) : [...prev, product] ); };

    const generateContent = async () => {
        if (selectedProducts.length === 0) { alert("Veuillez sélectionner au moins un produit."); return; }
        setIsLoading(true);
        setGeneratedText('');
        const productDetails = selectedProducts.map(p => `Produit: ${p.name} (${p.type}, ${p.category}). Points clés: ${p.keyPoints.join(', ')}`).join('\n');
        const systemPrompt = `Tu es un expert en communication. Ta mission est de rédiger un post prêt à l'emploi pour les réseaux sociaux (Facebook, LinkedIn). Le ton doit être professionnel, encourageant et mettre en avant les bénéfices concrets. Rédige le post directement, sans introduction. Le post doit inclure : 1. Un titre percutant avec emojis. 2. Un corps de texte fluide qui explique les avantages des produits sélectionnés. 3. Un "Conseil Pro" qui donne une astuce. 4. Une conclusion qui incite à l'action. 5. Des hashtags pertinents. N'utilise PAS de markdown.`;
        const userQuery = `Génère un post basé sur les produits suivants:\n${productDetails}\n\nInstructions complémentaires: ${brief}`;
        const apiKey = process.env.REACT_APP_GEMINI_API_KEY; 
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${apiKey}`;
        try {
          const response = await fetch(apiUrl, { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ contents: [{ parts: [{ text: userQuery }] }], systemInstruction: { parts: [{ text: systemPrompt }]}})});
          if (!response.ok) { throw new Error(`API error: ${response.status}`); }
          const result = await response.json();
          const text = result.candidates?.[0]?.content?.parts?.[0]?.text || "Désolé, une erreur est survenue.";
          setGeneratedText(text);
        } catch (error) { setGeneratedText(`Erreur de connexion à l'IA: ${error.message}.`); } 
        finally { setIsLoading(false); }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const contentData = {
            title: selectedProducts.length > 0 ? `Contenu pour ${selectedProducts.map(p => p.name).join(' & ')}` : "Nouveau Contenu",
            authorEmail: user.email,
            authorId: user.uid,
            date: new Date().toISOString(),
            products: selectedProducts.map(({id, name}) => ({id, name})), 
            brief: brief,
            text: generatedText,
            publishDate: publishDate ? new Date(publishDate).toISOString() : null,
            performance: existingContent?.performance || { likes: 0, shares: 0, comments: 0 }
        };
        if(existingContent?.id) { contentData.id = existingContent.id; }
        onContentSubmit(contentData);
    };

    const categories = [...new Set(productDatabase.map(p => p.category))].sort();

    return (
        <div>
            <button onClick={onBack} className="mb-6 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300">&larr; Retour</button>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-lg shadow space-y-6">
                    <div>
                        <h2 className="text-2xl font-bold mb-4">1. Sélection des Produits</h2>
                        <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
                            {productDatabase.length === 0 ? <p>Le catalogue est vide. L'administrateur doit en ajouter.</p> : categories.map(category => (
                                <div key={category}><h3 className="font-semibold text-lg text-pink-600 mb-2 sticky top-0 bg-white py-1">{category}</h3><div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{productDatabase.filter(p => p.category === category).map(product => (<button type="button" key={product.id} onClick={() => handleProductToggle(product)} className={`p-2 text-sm text-left rounded-md border-2 transition-all ${selectedProducts.find(p => p.id === product.id) ? 'bg-pink-500 border-pink-500 text-white shadow-lg' : 'bg-gray-100 border-gray-200 hover:border-pink-300'}`}>{product.name}</button>))}</div></div>
                            ))}
                        </div>
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold mb-4">2. Instructions</h2>
                        <div className="space-y-4">
                            <textarea value={brief} onChange={(e) => setBrief(e.target.value)} placeholder="Briefing optionnel (Ex: Mettre l'accent sur la saison des pluies, post pour le Mali...)" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500" rows="3"></textarea>
                            <div><label htmlFor="publishDate" className="block text-sm font-medium text-gray-700 mb-1">Date de publication (optionnel)</label><input type="date" id="publishDate" value={publishDate} onChange={(e) => setPublishDate(e.target.value)} className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500"/></div>
                        </div>
                    </div>
                    <button type="button" onClick={generateContent} disabled={isLoading} className="w-full py-3 text-lg font-semibold text-white bg-pink-500 rounded-lg hover:bg-pink-600 focus:outline-none focus:ring-4 focus:ring-pink-300 disabled:bg-gray-400">{isLoading ? 'Génération...' : 'Générer le Contenu'}</button>
                </div>
                <div className="bg-white p-6 rounded-lg shadow flex flex-col">
                    <h2 className="text-2xl font-bold mb-4">3. Résultat</h2>
                    {isLoading && <LoadingSpinner />}
                    <div className="prose max-w-none flex-grow h-96 overflow-y-auto border border-gray-200 rounded-lg p-4" dangerouslySetInnerHTML={{ __html: generatedText.replace(/\n/g, '<br/>') }} />
                    <button type="submit" disabled={!generatedText || isLoading} className="w-full mt-6 py-3 text-lg font-semibold text-white bg-green-500 rounded-lg hover:bg-green-600 focus:outline-none focus:ring-4 focus:ring-green-300 disabled:bg-gray-400">{existingContent ? 'Mettre à jour le Contenu' : 'Enregistrer le Contenu'}</button>
                </div>
            </form>
        </div>
    );
};

// --- AUTRES COMPOSANTS ---
const EditorialCalendar = ({ contents, navigate }) => {
    const [currentDate, setCurrentDate] = useState(new Date());
    const startDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    startDate.setDate(startDate.getDate() - (startDate.getDay() === 0 ? 6 : startDate.getDay() - 1));
    const days = Array.from({ length: 42 }, (_, i) => { const day = new Date(startDate); day.setDate(day.getDate() + i); return day; });
    const goToPreviousMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    const goToNextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    const isSameDay = (a, b) => a.toISOString().split('T')[0] === b.toISOString().split('T')[0];
    const statusInfo = { pending: {bg: 'bg-yellow-100', text_color: 'text-yellow-800', border: 'border-yellow-500' }, approved: { bg: 'bg-green-100', text_color: 'text-green-800', border: 'border-green-500' }, rejected: { bg: 'bg-red-100', text_color: 'text-red-800', border: 'border-red-500' },};

    return (
        <div>
            <div className="flex justify-between items-center mb-6"><h2 className="text-3xl font-bold text-gray-900">Calendrier Éditorial</h2><div className="flex items-center space-x-2"><button onClick={goToPreviousMonth} className="p-2 rounded-full bg-gray-200 hover:bg-gray-300"><svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg></button><h3 className="text-xl font-semibold w-48 text-center capitalize">{currentDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</h3><button onClick={goToNextMonth} className="p-2 rounded-full bg-gray-200 hover:bg-gray-300"><svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg></button></div></div>
            <div className="bg-white rounded-lg shadow overflow-hidden"><div className="grid grid-cols-7 text-center font-bold text-gray-600 border-b">{['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map(dayName => (<div key={dayName} className="py-3">{dayName}</div>))}</div><div className="grid grid-cols-7 h-[70vh]">{days.map((d, index) => { const isCurrentMonth = d.getMonth() === currentDate.getMonth(); const contentsForDay = contents.filter(c => c.publishDate && isSameDay(new Date(c.publishDate), d)); return (<div key={index} className={`border-r border-b p-2 flex flex-col ${isCurrentMonth ? 'bg-white' : 'bg-gray-50 text-gray-400'} overflow-y-auto`}><span className="font-bold">{d.getDate()}</span><div className="mt-1 space-y-1 flex-grow">{contentsForDay.map(content => (<div key={content.id} onClick={() => navigate('generator', content)} className={`p-1.5 rounded-md text-xs cursor-pointer hover:shadow-md border-l-4 bg-green-100 text-green-800 border-green-500`}><p className="font-semibold truncate">{content.title}</p></div>))}</div></div>)})}</div></div>
        </div>
    );
};
const PerformanceDashboard = ({ contents, onOpenModal }) => {
    const approvedContents = useMemo(() => contents.sort((a,b) => new Date(b.date) - new Date(a.date)), [contents]);
    const totalLikes = useMemo(() => approvedContents.reduce((acc, curr) => acc + (curr.performance?.likes || 0), 0), [approvedContents]);
    const totalShares = useMemo(() => approvedContents.reduce((acc, curr) => acc + (curr.performance?.shares || 0), 0), [approvedContents]);
    const totalComments = useMemo(() => approvedContents.reduce((acc, curr) => acc + (curr.performance?.comments || 0), 0), [approvedContents]);

    return (
        <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-6">Tableau de Performance</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8"><div className="bg-white p-6 rounded-lg shadow text-center"><h3 className="text-4xl font-bold text-pink-500">{totalLikes}</h3><p className="text-gray-600 mt-1">Total J'aime</p></div><div className="bg-white p-6 rounded-lg shadow text-center"><h3 className="text-4xl font-bold text-pink-500">{totalShares}</h3><p className="text-gray-600 mt-1">Total Partages</p></div><div className="bg-white p-6 rounded-lg shadow text-center"><h3 className="text-4xl font-bold text-pink-500">{totalComments}</h3><p className="text-gray-600 mt-1">Total Commentaires</p></div></div>
            <div className="bg-white rounded-lg shadow overflow-hidden"><table className="min-w-full divide-y divide-gray-200"><thead className="bg-gray-50"><tr><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Titre</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th><th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">J'aime</th><th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Partages</th><th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Comm.</th><th></th></tr></thead><tbody className="bg-white divide-y divide-gray-200">{approvedContents.map(content => (<tr key={content.id}><td className="px-6 py-4"><div className="text-sm font-medium text-gray-900 truncate w-80">{content.title}</div></td><td className="px-6 py-4 text-sm text-gray-500">{new Date(content.date).toLocaleDateString('fr-FR')}</td><td className="px-6 py-4 text-sm text-center font-bold">{content.performance?.likes || 0}</td><td className="px-6 py-4 text-sm text-center font-bold">{content.performance?.shares || 0}</td><td className="px-6 py-4 text-sm text-center font-bold">{content.performance?.comments || 0}</td><td className="px-6 py-4 text-sm font-medium"><button onClick={() => onOpenModal(content)} className="text-pink-600 hover:text-pink-900">Mettre à jour</button></td></tr>))}</tbody></table>{approvedContents.length === 0 && <p className="text-center text-gray-500 py-10">Aucun contenu créé pour le moment.</p>}</div>
        </div>
    );
};
const PerformanceModal = ({ content, onClose, onSave }) => {
    const [likes, setLikes] = useState(content.performance?.likes || '');
    const [shares, setShares] = useState(content.performance?.shares || '');
    const [comments, setComments] = useState(content.performance?.comments || '');
    const handleSave = () => { onSave(content.id, { likes: Number(likes) || 0, shares: Number(shares) || 0, comments: Number(comments) || 0 });};
    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-30 flex items-center justify-center"><div className="bg-white p-8 rounded-lg shadow-xl w-full max-w-md"><h3 className="text-2xl font-bold mb-2">Mettre à jour les performances</h3><p className="text-gray-600 mb-6 truncate">Pour : <span className="font-semibold">{content.title}</span></p><div className="space-y-4"><div><label htmlFor="likes" className="block text-sm font-medium text-gray-700">J'aime</label><input type="number" id="likes" value={likes} onChange={e => setLikes(e.target.value)} className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"/></div><div><label htmlFor="shares" className="block text-sm font-medium text-gray-700">Partages</label><input type="number" id="shares" value={shares} onChange={e => setShares(e.target.value)} className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"/></div><div><label htmlFor="comments" className="block text-sm font-medium text-gray-700">Commentaires</label><input type="number" id="comments" value={comments} onChange={e => setComments(e.target.value)} className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"/></div></div><div className="flex justify-end space-x-4 mt-8"><button onClick={onClose} className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300 font-semibold">Annuler</button><button onClick={handleSave} className="px-4 py-2 rounded bg-pink-500 text-white hover:bg-pink-600 font-semibold">Enregistrer</button></div></div></div>
    );
};
const ProductDashboard = ({ productDatabase, onAdd, onUpdate, onDelete }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const categories = [...new Set(productDatabase.map(p => p.category))].sort();
    const openModal = (product = null) => { setEditingProduct(product); setIsModalOpen(true); };
    const closeModal = () => { setIsModalOpen(false); setEditingProduct(null); };
    const handleSave = (productData) => { if (editingProduct) { onUpdate(editingProduct.id, productData); } else { onAdd(productData); } closeModal(); };
    return (
        <div>
            <div className="flex justify-between items-center mb-6"><h2 className="text-3xl font-bold text-gray-900">Gestion du Catalogue</h2><button onClick={() => openModal()} className="px-5 py-2.5 text-base font-medium text-white bg-pink-500 rounded-lg hover:bg-pink-600 focus:outline-none focus:ring-4 focus:ring-pink-300 shadow-lg">+ Ajouter un Produit</button></div>
            {productDatabase.length === 0 ? <p className="text-center text-gray-500 py-10">Le catalogue est vide. Cliquez sur "Ajouter un Produit" pour commencer.</p> : <div className="space-y-6">{categories.map(category => (<div key={category}><h3 className="text-2xl font-bold text-pink-600 mb-3">{category}</h3><div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">{productDatabase.filter(p => p.category === category).map(product => (<div key={product.id} className="bg-white p-4 rounded-lg shadow-md flex flex-col justify-between"><div><h4 className="font-bold text-lg">{product.name} <span className="text-sm font-normal text-gray-500">({product.brand})</span></h4><p className="text-sm text-gray-600 mb-2">{product.type}</p><ul className="list-disc list-inside text-sm space-y-1">{product.keyPoints.map((point, index) => <li key={index}>{point}</li>)}</ul></div><div className="flex justify-end space-x-2 mt-4"><button onClick={() => openModal(product)} className="text-sm font-medium text-blue-600 hover:underline">Modifier</button><button onClick={() => onDelete(product.id)} className="text-sm font-medium text-red-600 hover:underline">Supprimer</button></div></div>))}</div></div>))}</div>}
            {isModalOpen && <ProductFormModal product={editingProduct} onSave={handleSave} onClose={closeModal} />}
        </div>
    );
};
const ProductFormModal = ({ product, onSave, onClose }) => {
    const [name, setName] = useState(product?.name || '');
    const [category, setCategory] = useState(product?.category || '');
    const [brand, setBrand] = useState(product?.brand || '');
    const [type, setType] = useState(product?.type || '');
    const [keyPoints, setKeyPoints] = useState(product?.keyPoints?.join('\n') || '');
    const handleSubmit = (e) => { e.preventDefault(); const productData = { name, category, brand, type, keyPoints: keyPoints.split('\n').filter(point => point.trim() !== '') }; onSave(productData); };
    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-30 flex items-center justify-center"><div className="bg-white p-8 rounded-lg shadow-xl w-full max-w-lg"><h3 className="text-2xl font-bold mb-6">{product ? 'Modifier le Produit' : 'Ajouter un Produit'}</h3><form onSubmit={handleSubmit} className="space-y-4"><div className="grid grid-cols-1 md:grid-cols-2 gap-4"><div><label htmlFor="name" className="block text-sm font-medium text-gray-700">Nom du Produit</label><input type="text" id="name" value={name} onChange={e => setName(e.target.value)} required className="mt-1 w-full p-2 border border-gray-300 rounded-md"/></div><div><label htmlFor="category" className="block text-sm font-medium text-gray-700">Catégorie</label><input type="text" id="category" value={category} onChange={e => setCategory(e.target.value)} required className="mt-1 w-full p-2 border border-gray-300 rounded-md"/></div><div><label htmlFor="brand" className="block text-sm font-medium text-gray-700">Marque</label><input type="text" id="brand" value={brand} onChange={e => setBrand(e.target.value)} required className="mt-1 w-full p-2 border border-gray-300 rounded-md"/></div><div><label htmlFor="type" className="block text-sm font-medium text-gray-700">Type</label><input type="text" id="type" value={type} onChange={e => setType(e.target.value)} required className="mt-1 w-full p-2 border border-gray-300 rounded-md"/></div></div><div><label htmlFor="keyPoints" className="block text-sm font-medium text-gray-700">Points Clés (un par ligne)</label><textarea id="keyPoints" rows="5" value={keyPoints} onChange={e => setKeyPoints(e.target.value)} className="mt-1 w-full p-2 border border-gray-300 rounded-md" placeholder="Point clé 1&#10;Point clé 2&#10;Point clé 3"></textarea></div><div className="flex justify-end space-x-4 pt-4"><button type="button" onClick={onClose} className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300 font-semibold">Annuler</button><button type="submit" className="px-4 py-2 rounded bg-pink-500 text-white hover:bg-pink-600 font-semibold">Enregistrer</button></div></form></div></div>
    );
};

export default App;