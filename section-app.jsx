// Standalone renderer — picks Variant10 on narrow viewports, Variant9 on wide.
// Breakpoint: 768px (typical tablet boundary).
function ResponsiveSection() {
  const [isMobile, setIsMobile] = React.useState(typeof window !== 'undefined' && window.innerWidth < 768);
  React.useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return isMobile ? <Variant10 /> : <Variant9 />;
}
ReactDOM.createRoot(document.getElementById('root')).render(<ResponsiveSection />);
