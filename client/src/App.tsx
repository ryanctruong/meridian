import { Routes, Route } from 'react-router';

import Navbar from './components/Navbar/Navbar';
import FirstWorkspace from './components/FirstWorkspace/FirstWorkspace'; 

const App = () => {
    return (
        <div className="flex min-h-screen">
            <Navbar />
            <main className="min-w-0 flex-1 p-4">
                <Routes>
                    <Route path="/" element={<FirstWorkspace />} />
                </Routes>
            </main>
        </div>

    )
}

export default App;