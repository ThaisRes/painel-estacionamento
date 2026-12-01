
'use client';

import { useEffect, useState } from 'react';
import mqtt from 'mqtt';

const BROKER = 'wss://iot.coreflux.cloud:443/mqtt';
const PREFIXO = 'senai_estacionamento';

type Vaga = { estado: string; visto: number };

export default function Painel() {
  const [vagas, setVagas] = useState<Record<string, Vaga>>({});
  const [conectado, setConectado] = useState(false);

  useEffect(() => {
    const cliente = mqtt.connect(BROKER, {
      clientId: 'painel-' + Math.random().toString(16).slice(2, 10),
    });

    cliente.on('connect', () => {
      setConectado(true);

      cliente.subscribe(`${PREFIXO}/vaga/+/estado`, (err) => {
        if (err) {
          console.error('Erro ao assinar tópicos:', err);
        } else {
          console.log('Inscrito no filtro:', `${PREFIXO}/vaga/+/estado`);
        }
      });
    });

    cliente.on('message', (topico, payload) => {
      const partes = topico.split('/');

      const codigo = partes[2];
      const estado = payload.toString();

      setVagas((anteriores) => ({...anteriores, [codigo]: {
          estado: estado,
          visto: Date.now(),
        },
      }));
    });

    cliente.on('close', () => setConectado(false));

    return () => { cliente.end(true); }; // NÃO APAGUE ESTA LINHA — leia o aviso
  }, []);

  const codigos = Object.keys(vagas).sort();

  const totalLivres = codigos.filter(
    (codigo) => vagas[codigo].estado === 'livre'
  ).length;

  return (
    <main style={{ padding: '30px', fontFamily: 'Arial, sans-serif' }}>
    <h1>Painel de Estacionamento Inteligente</h1>

    <p>
      Conexão MQTT:{' '}
      <strong style={{ color: conectado ? 'green' : 'red' }}>
        {conectado ? 'Conectado' : 'Desconectado'}
      </strong>
    </p>

    <div className="mb-6 max-w-xs rounded-xl bg-green-100 p-5">
      <h2 className="text-green-900">Vagas livres</h2>
      <p className="text-4xl font-bold text-green-900">
        {totalLivres} / {codigos.length}
      </p>
    </div>

    <h2>Mapa de vagas</h2>

    <div>
      <div className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-[15px]">
        {codigos.map((codigo) => {
          const livre = vagas[codigo].estado === 'livre';

          return (
            <div key={codigo}
              className={`rounded-xl p-[25px_15px] text-center font-bold text-white ${livre ? 'bg-[#2e7d32]' : 'bg-[#c62828]'}`}
            >
              <h3>{codigo}</h3>
              <p>{livre ? 'LIVRE' : 'OCUPADA'}</p>
            </div>
          );
        })}
      </div>
    </div>
  </main>
  );
}
