import React, { useEffect, useState } from 'react';

import { Button } from '@/components/Button';
import { CardCollapse } from '@/components/CardCollapse';
import { Drawer } from '@/components/Drawer';
import { DrawerCollapse } from '@/components/DrawerCollapse';
import { IconView } from '@/components/IconView';
import { Input } from '@/components/Input';
import { useLoading } from '@/components/Loading';
import { useModal } from '@/components/Modal';
import type { DropdownOption } from '@/components/Select';
import DropdownSelect from '@/components/Select/main';
import { Switch } from '@/components/Switch';
import { useToastification } from '@/components/Toastification';
// import { Tooltip } from '@/components/Tooltip';
import { useTranslation } from '@/hooks';
import { useHttpClient } from '@/hooks/HttpClient/useHttpClient';
import { buildMyIndApiUrl } from '@/components/Navbar/useEnvironmentLinks';
import type { HttpErrorInspect } from '@/http';

const HomePage = () => {
  const { t } = useTranslation();
  const { showToast, clearAllToasts } = useToastification();
  const { startLoading, stopLoading } = useLoading();
  const { showModal, clearAllModals } = useModal();
  const [open, setOpen] = useState(false);
  const [open2, setOpen2] = useState(false);
  const [name, setName] = useState('');
  const [selected, setSelected] = useState<DropdownOption | null>(null);

  const options: DropdownOption[] = [
    { id: 1, text: 'Opção 1' },
    { id: 2, text: 'Opção 2' },
    { id: 3, text: 'Opção 3' },
  ];
  const [isSwitch, setIsSwitch] = useState(false);
  const httpClient = useHttpClient();

  const test = async () => {
    try {
      const testResult = await httpClient.get(buildMyIndApiUrl('/api/user/permissions'));
      console.log(testResult);
    } catch (error: unknown) {
      const responseError = error as HttpErrorInspect;

      console.log(responseError.status);
    }
  };
  React.useEffect(() => {
    test();

    setTimeout(() => {
      httpClient.abortAllRequests();
    }, 1000);
  }, []);

  const handleMultipleToasts = () => {
    showToast({
      variant: 'info',
      title: 'Toast 1',
      description: 'Primeiro toast da sequência',
      duration: 15000,
    });

    setTimeout(() => {
      showToast({
        variant: 'warning',
        title: 'Toast 2',
        description: 'Segundo toast da sequência',
        duration: 15000,
      });
    }, 500);

    setTimeout(() => {
      showToast({
        variant: 'success',
        title: 'Toast 3',
        description:
          'Terceiro toast da sequência - clique em "Limpar Todos" para ver a animação escalonada',
        duration: 15000,
      });
    }, 1000);
  };

  const closeAllDrawers = () => {
    setOpen(false);
    setOpen2(false);
  };

  useEffect(() => {
    startLoading();
    showToast({
      variant: 'success',
      title: 'Operação Concluída!',
      description: 'Dados processados com sucesso em 3 segundos',
      duration: 1000,
    });

    setTimeout(() => {
      stopLoading();
    }, 2000);
  }, []);

  const handleShowMultipleModals = () => {
    // Primeiro modal
    showModal({
      variant: 'default',
      title: '🔗 Modal Sequencial 1/3',
      children: (
        <div style={{ padding: '10px' }}>
          <p>Este é o primeiro modal de uma sequência.</p>
          <p>Demonstra o sistema de empilhamento e remoção escalonada.</p>
        </div>
      ),
      footerContent: (
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
          <Button
            label="Próximo Modal"
            scheme="square"
            variant="contained"
            color="default"
            size="md"
            onClick={() =>
              showModal({
                variant: 'default',
                title: '🔗 Modal Sequencial 2/3',
                children: (
                  <div style={{ padding: '10px' }}>
                    <p>Segundo modal da sequência!</p>
                    <p>Note como os z-index são gerenciados automaticamente.</p>
                  </div>
                ),
                footerContent: (
                  <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                    <Button
                      label="Último Modal"
                      scheme="square"
                      variant="contained"
                      color="default"
                      size="md"
                      onClick={() =>
                        showModal({
                          variant: 'default',
                          title: '🎉 Modal Final 3/3',
                          children: (
                            <div style={{ padding: '10px' }}>
                              <p>Último modal da sequência!</p>
                              <p>
                                Clique em "Fechar Todos" para ver a animação escalonada de remoção.
                              </p>
                            </div>
                          ),
                          footerContent: (
                            <Button
                              label="🧹 Fechar Todos (veja a animação)"
                              scheme="square"
                              variant="contained"
                              color="danger"
                              size="md"
                              onClick={() => {
                                clearAllModals();
                                showToast({
                                  variant: 'success',
                                  title: 'Sequência Finalizada',
                                  description:
                                    'Todos os modais foram fechados com animação escalonada',
                                  duration: 5000,
                                });
                              }}
                            />
                          ),
                        })
                      }
                    />
                  </div>
                ),
              })
            }
          />
        </div>
      ),
      zIndex: 1000,
    });
  };

  return (
    <div className="home-page__container">
      {t('dashboardPage.welcome')}
      <div style={{ padding: 20, maxWidth: 400 }}>
        <DropdownSelect
          label="Escolha uma opção"
          placeholder="Selecione..."
          align="center"
          options={options}
          selectedOption={selected}
          onSelect={(option) => setSelected(option)}
          state={{
            error: false,
            feedback: 'Campo obrigatório',
          }}
        />
        <DropdownSelect
          label="Escolha uma opção"
          placeholder="Selecione..."
          align="center"
          options={options}
          selectedOption={selected}
          onSelect={(option) => setSelected(option)}
          state={{
            error: true,
            feedback: 'Campo obrigatório',
          }}
        />
        <DropdownSelect
          label="Escolha uma opção"
          placeholder="Selecione..."
          align="center"
          options={options}
          selectedOption={selected}
          onSelect={(option) => setSelected(option)}
          disabled
          state={{
            error: false,
            feedback: '',
          }}
        />

        {selected && (
          <div style={{ marginTop: 16 }}>
            Você selecionou: <strong>{selected.text}</strong>
          </div>
        )}
      </div>
      <Input
        label="Nome"
        type="text"
        value={name}
        placeholder="Digite seu nome"
        onChange={(e) => setName(e.target.value)}
        state={{
          error: true,
          feedback: 'Campo obrigatório',
        }}
      />
      <button onClick={() => setOpen(true)}>Abrir Drawer 1 </button>
      <Button
        label="📚 Múltiplos Toasts"
        scheme="square"
        variant="outline"
        color="default"
        size="md"
        onClick={handleMultipleToasts}
      />

      <Button
        label="🔗 Múltiplos Modais (3)"
        scheme="square"
        variant="outline"
        color="default"
        size="md"
        onClick={handleShowMultipleModals}
      />

      <Drawer
        open={open}
        title="Drawer title"
        onClose={() => closeAllDrawers()}
        position={open2 ? 'left' : 'right'}
        iconName={open2 ? undefined : 'close'}
        width="50"
        overlay={open2 ? false : true}
        footerContent={
          open2 ? null : (
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <Button
                label="Cancelar"
                scheme="square"
                variant="outline"
                color="default"
                size="md"
                onClick={() => closeAllDrawers()}
              />
              <Button
                label="Salvar"
                scheme="square"
                variant="contained"
                color="default"
                size="md"
                onClick={() => {}}
              />
            </div>
          )
        }
      >
        <h2>Conteúdo do Drawer</h2>
        <p>Você pode colocar qualquer coisa aqui.</p>
        <button onClick={() => setOpen2(true)}>Abrir Drawer 2</button>
      </Drawer>
      <Drawer
        open={open2}
        title="Drawer title 2"
        onClose={() => setOpen2(false)}
        position="right"
        iconName="close"
        width="50"
        footerContent={
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
            <Button
              label="Cancelar"
              scheme="square"
              variant="outline"
              color="default"
              size="md"
              onClick={() => setOpen2(false)}
            />
            <Button
              label="Salvar"
              scheme="square"
              variant="contained"
              color="default"
              size="md"
              onClick={() => {}}
            />
          </div>
        }
      >
        <h2>Conteúdo do Drawer</h2>
        <p>Você pode colocar qualquer coisa aqui.</p>
      </Drawer>
      <button
        onClick={() => {
          console.log('Button clicked');
          showToast({
            variant: 'success',
            title: 'Operação Concluída!',
            description: 'Dados processados com sucesso em 3 segundos',
            duration: 4000,
          });
        }}
      >
        aaa
      </button>

      <button
        onClick={() => {
          clearAllToasts();
        }}
      >
        b
      </button>
      {/* <Tooltip
        content="Texto vindo da direita"
        contentProps={{ side: 'right', sideOffset: 10 }}
      >
        <button>Hover me!</button>
      </Tooltip> */}
      <IconView
        library="outline"
        name="alert"
      />

      <CardCollapse
        headerContent={
          <>
            <div>aa</div>
            <div>aa</div>
          </>
        }
        title="oi"
        open={isSwitch}
        onOpenChange={(opened) => setIsSwitch(opened)}
        full
      >
        <div>aa</div>
      </CardCollapse>

      <DrawerCollapse
        title="oi"
        open={isSwitch}
        onOpenChange={(opened) => setIsSwitch(opened)}
        full
      >
        <div>aaaa</div>
      </DrawerCollapse>

      <br />
      <br />
      <div
        style={{
          display: 'flex',
          gap: '10px',
          flexDirection: 'column',
        }}
      >
        <h2>
          <b>switch</b>
        </h2>

        <Switch
          checked={isSwitch}
          onChange={() => setIsSwitch(!isSwitch)}
          label="xl"
          size="xl"
        />

        <Switch
          checked={isSwitch}
          onChange={() => setIsSwitch(!isSwitch)}
          label="lg"
          size="lg"
        />

        <Switch
          checked={isSwitch}
          onChange={() => setIsSwitch(!isSwitch)}
          label="md"
          size="md"
        />

        <Switch
          checked={isSwitch}
          onChange={() => setIsSwitch(!isSwitch)}
          label="sm"
          size="sm"
        />

        <Switch
          checked={isSwitch}
          onChange={() => setIsSwitch(!isSwitch)}
          label="xl"
          size="xl"
          disabled
        />

        <Switch
          checked={isSwitch}
          onChange={() => setIsSwitch(!isSwitch)}
          label="lg"
          size="lg"
          disabled
        />

        <Switch
          checked={isSwitch}
          onChange={() => setIsSwitch(!isSwitch)}
          label="md"
          size="md"
          disabled
        />

        <Switch
          checked={isSwitch}
          onChange={() => setIsSwitch(!isSwitch)}
          label="sm"
          size="sm"
          disabled
        />
      </div>
      {/* <Footer /> */}
    </div>
  );
};

HomePage.displayName = 'HomePage';

export default HomePage;
