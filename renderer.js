// Function to open send window
function openSend() {
    window.electronAPI.openSendWindow()
        .catch(err => {
            console.error('Failed to open send window:', err);
            alert('Failed to open send window. Please try again.');
        });
}

// Function to open history window
function openHistory() {
    window.electronAPI.openHistoryWindow()
        .catch(err => {
            console.error('Failed to open history window:', err);
            alert('Failed to open history window. Please try again.');
        });
}

// Add click effects to cards and enhanced interactions
document.addEventListener('DOMContentLoaded', () => {
    const cards = document.querySelectorAll('.menu-card');
    
    cards.forEach((card, index) => {
        // Add ripple effect on click
        card.addEventListener('click', (e) => {
            if (!e.target.closest('button')) {
                // Ripple effect
                const ripple = document.createElement('div');
                ripple.style.position = 'absolute';
                ripple.style.borderRadius = '50%';
                ripple.style.background = 'rgba(255, 255, 255, 0.5)';
                ripple.style.width = '20px';
                ripple.style.height = '20px';
                ripple.style.top = (e.clientY - card.getBoundingClientRect().top - 10) + 'px';
                ripple.style.left = (e.clientX - card.getBoundingClientRect().left - 10) + 'px';
                ripple.style.animation = 'rippleEffect 0.6s ease-out';
                ripple.style.pointerEvents = 'none';
                card.style.position = 'relative';
                card.style.overflow = 'hidden';
                card.appendChild(ripple);
                
                setTimeout(() => ripple.remove(), 600);
                
                // Click animation
                card.style.transform = 'scale(0.98)';
                setTimeout(() => {
                    card.style.transform = '';
                }, 150);
            }
        });
        
        // Add hover glow effect
        card.addEventListener('mouseenter', () => {
            card.style.boxShadow = '0 15px 40px rgba(52, 152, 219, 0.3)';\n        });
        
        card.addEventListener('mouseleave', () => {
            card.style.boxShadow = '0 8px 25px rgba(0, 0, 0, 0.1)';\n        });
    });
    
    // Add ripple animation keyframes
    if (!document.querySelector('style[data-ripple]')) {
        const style = document.createElement('style');
        style.setAttribute('data-ripple', 'true');
        style.textContent = `
            @keyframes rippleEffect {
                to {
                    width: 300px;
                    height: 300px;
                    opacity: 0;
                }
            }
        `;
        document.head.appendChild(style);
    }
});

// Add smooth fade-in for pending request cards when they load
window.addEventListener('load', () => {
    const pendingCards = document.querySelectorAll('.pending-request-card');
    pendingCards.forEach((card, index) => {
        card.style.animation = `slideInUp 0.5s ease-out ${index * 0.1}s both`;
    });
});

// Add animation keyframes if not present
if (!document.querySelector('style[data-animations]')) {
    const style = document.createElement('style');
    style.setAttribute('data-animations', 'true');
    style.textContent = `
        @keyframes slideInUp {
            from {
                transform: translateY(20px);
                opacity: 0;
            }
            to {
                transform: translateY(0);
                opacity: 1;
            }
        }
    `;
    document.head.appendChild(style);
}