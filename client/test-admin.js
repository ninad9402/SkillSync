const axios = require('axios');

async function testAdmin() {
    try {
        console.log('Logging in as admin...');
        const loginRes = await axios.post('http://localhost:5001/api/auth/login', {
            email: 'admin@skillsync.com',
            password: 'adminpassword123'
        });
        
        const token = loginRes.data.token;
        console.log('Obtained token:', token.substring(0, 20) + '...');
        
        console.log('Fetching pending lectures...');
        const pendingRes = await axios.get('http://localhost:5001/api/lectures/pending', {
            headers: { Authorization: `Bearer ${token}` }
        });
        
        const lectures = pendingRes.data;
        console.log(`Found ${lectures.length} pending lectures.`);
        
        if (lectures.length > 0) {
            const first = lectures[0];
            console.log(`Attempting to approve lecture: ${first._id}`);
            
            try {
                const appRes = await axios.put(`http://localhost:5001/api/lectures/${first._id}/approve`, {}, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                console.log('Success:', appRes.data);
            } catch (err) {
                console.error('Failure approving:', err.response ? err.response.data : err.message);
            }
        }
    } catch (err) {
        console.error('Fatal error in script:', err.response ? err.response.data : err.message);
    }
}

testAdmin();
