import { Routes, Route } from 'react-router';

import Navbar from './components/Navbar/Navbar';
import Overview from './pages/Overview/Overview'; 

const App = () => {
    return (
        <div className="flex min-h-screen">
            <Navbar />
            <main className="p-4">
                <Routes>
                    <Route path="/" element={<Overview />} />
                </Routes>
            </main>
        </div>

    )
}

export default App;