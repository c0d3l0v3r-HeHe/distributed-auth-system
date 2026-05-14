# jp-backend

To install dependencies:

```bash
bun install
```

To run:

```bash
bun run index.ts
```

This project was created using `bun init` in bun v1.3.13. [Bun](https://bun.com) is a fast all-in-one JavaScript runtime.


# TOTP 

- otplib is used for the generation of the TOTPs 
- In authenticator options the window was choosen to be 1 allowing the token to be used within 30 second window.



# Cryptographic File Save

- AES-256-CBC is used for encrypting the buffer. Symmetric encryption algorithm was used because the files are residing on the VM or the server itself and are not going to be travelling over the web, so MITM is out of picture.

### AES-256_CBC
- Data is split into 16-byte blocks. Before each block is encrypted, it’s XORed with the previous ciphertext block; the first block is XORed with a random IV (initialization vector).
In short : 
1. First block uses IV
2. Each next block depends on the previous encrypted block
3. Decryption reverses this chain with the same key + IV

- Encryption Key is Defined in the .env of the file ( Not uploaded to the Github )

# jp-backend
