import CipherFlow from '@/components/cipher-flow';

export const metadata = {
  title: 'DeCode',
  description: 'Interactive AES-256-CBC encryption and decryption demonstration',
};

export default function Page() {
  return <CipherFlow />;
}
